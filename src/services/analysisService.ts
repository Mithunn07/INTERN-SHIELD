import { getSupabaseClient, isSupabaseConfigured, supabaseConfig } from '@/lib/supabase';
import { runLocalDemoAnalysis } from '@/services/demoAnalyzer';
import {
  buildExplainableHighlights,
  extractCompanyIntelligence,
  extractOfferMetadata,
  type ValidatedFlag,
} from '../../supabase/functions/analyze-offer/engine';
import type {
  AnalysisResult,
  ApplicationStage,
  CompanyIntelligence,
  CriticalWarning,
  DetectedIndicator,
  ExplainableHighlight,
  OfferMetadata,
  PositiveObservation,
  RiskLevel,
  SavedAssessmentRecord,
  SourceType,
} from '@/types/assessment';

const forceDemoMode = import.meta.env.VITE_USE_DEMO_ANALYZER === 'true';
const LOCAL_TRACKER_OVERRIDES_KEY = 'internshield_tracker_overrides_v1';

interface LocalTrackerOverride {
  application_stage: ApplicationStage;
  application_date: string | null;
  application_notes: string;
  updated_at: string;
}

function readLocalTrackerOverrides(): Record<string, LocalTrackerOverride> {
  try {
    const raw = localStorage.getItem(LOCAL_TRACKER_OVERRIDES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, LocalTrackerOverride>) : {};
  } catch {
    return {};
  }
}

function writeLocalTrackerOverride(offerId: string, override: LocalTrackerOverride): void {
  try {
    const all = readLocalTrackerOverrides();
    all[offerId] = override;
    localStorage.setItem(LOCAL_TRACKER_OVERRIDES_KEY, JSON.stringify(all));
  } catch {
    // ignore storage errors
  }
}

function isMissingSchemaColumnError(message: string | undefined): boolean {
  if (!message) return false;
  return /column .* does not exist|PGRST204|schema cache|42703/i.test(message);
}

export function hydrateAssessmentIntelligence(record: {
  redacted_text: string;
  company_name: string | null;
  flags: DetectedIndicator[];
  positive_observations: PositiveObservation[];
  company_intelligence?: CompanyIntelligence | null;
  offer_metadata?: OfferMetadata | null;
  explainable_highlights?: ExplainableHighlight[] | null;
}): {
  company_intelligence: CompanyIntelligence;
  offer_metadata: OfferMetadata;
  explainable_highlights: ExplainableHighlight[];
} {
  const hasStoredIntel =
    record.company_intelligence &&
    typeof record.company_intelligence === 'object' &&
    'domain_consistency' in record.company_intelligence;

  const company_intelligence = hasStoredIntel
    ? (record.company_intelligence as CompanyIntelligence)
    : extractCompanyIntelligence(record.redacted_text, record.company_name);

  const hasStoredMeta =
    record.offer_metadata &&
    typeof record.offer_metadata === 'object' &&
    'stipend_display' in record.offer_metadata;

  const offer_metadata = hasStoredMeta
    ? (record.offer_metadata as OfferMetadata)
    : extractOfferMetadata(record.redacted_text, record.positive_observations);

  const validatedFlags: ValidatedFlag[] = record.flags
    .filter((f) => f.detected)
    .map((f) => ({
      ...f,
      detected: true,
      critical: Boolean(f.critical),
    }));

  const hasStoredHighlights =
    Array.isArray(record.explainable_highlights) && record.explainable_highlights.length > 0;

  const explainable_highlights = hasStoredHighlights
    ? (record.explainable_highlights as ExplainableHighlight[])
    : buildExplainableHighlights(record.redacted_text, validatedFlags, company_intelligence);

  return {
    company_intelligence,
    offer_metadata,
    explainable_highlights,
  };
}

export async function analyzeOfferWithBackend(
  reviewedText: string,
  sourceType: SourceType
): Promise<AnalysisResult> {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Backend unavailable: Supabase credentials (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY) are not configured. Configure Supabase and deploy the analyze-offer Edge Function with GEMINI_API_KEY to run AI analysis.'
    );
  }

  const client = getSupabaseClient();
  const {
    data: { session },
  } = await client.auth.getSession();

  const endpoint = `${supabaseConfig.url.replace(/\/$/, '')}/functions/v1/analyze-offer`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    apikey: supabaseConfig.anonKey,
  };
  if (session?.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`;
  }

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        reviewed_text: reviewedText,
        source_type: sourceType,
      }),
    });
  } catch {
    throw new Error(
      'Could not reach the InternShield AI analysis service. Verify your network connection and that the Supabase analyze-offer Edge Function is deployed.'
    );
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const serverMessage =
      payload && typeof payload === 'object'
        ? 'error' in payload
          ? String((payload as { error: unknown }).error)
          : 'message' in payload
          ? String((payload as { message: unknown }).message)
          : `Analysis service returned HTTP ${response.status}.`
        : `Analysis service returned HTTP ${response.status}.`;
    throw new Error(serverMessage);
  }

  const raw = payload as AnalysisResult;
  const hydrated = hydrateAssessmentIntelligence({
    redacted_text: raw.redacted_text,
    company_name: raw.company_name ?? null,
    flags: Array.isArray(raw.flags) ? raw.flags : [],
    positive_observations: Array.isArray(raw.positive_observations) ? raw.positive_observations : [],
    company_intelligence: raw.company_intelligence ?? null,
    offer_metadata: raw.offer_metadata ?? null,
    explainable_highlights: raw.explainable_highlights ?? null,
  });

  return {
    ...raw,
    ...hydrated,
    analysis_mode: 'gemini-live',
  };
}

/**
 * Modular analysis entrypoint:
 * Uses the live Supabase Edge Function + Gemini API when deployed and configured,
 * and falls back cleanly to deterministic Local Demo Mode when API keys or Edge Functions
 * are not yet provisioned (so the app remains fully testable locally without paid keys).
 */
export async function analyzeOffer(
  reviewedText: string,
  sourceType: SourceType
): Promise<AnalysisResult> {
  if (forceDemoMode || !isSupabaseConfigured) {
    return runLocalDemoAnalysis(reviewedText, sourceType);
  }

  try {
    return await analyzeOfferWithBackend(reviewedText, sourceType);
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    const isUnprovisioned =
      /HTTP 404|HTTP 503|not found|not configured|Could not reach|Supabase credentials|GEMINI_API_KEY/i.test(
        message
      );
    if (isUnprovisioned) {
      return runLocalDemoAnalysis(reviewedText, sourceType);
    }
    throw err;
  }
}

export async function saveAssessmentToDatabase(
  result: AnalysisResult,
  userId: string
): Promise<{ offerId: string; analysisId: string }> {
  const client = getSupabaseClient();
  const {
    data: { user: activeUser },
  } = await client.auth.getUser();
  const ownerId = activeUser?.id || userId;

  const baseOfferPayload = {
    user_id: ownerId,
    source_type: result.source_type,
    company_name: result.company_name ?? null,
    role_title: result.role_title ?? null,
    redacted_text: result.redacted_text,
  };

  const extendedOfferPayload = {
    ...baseOfferPayload,
    company_website: result.company_intelligence?.company_website ?? null,
    recruiter_email_domain: result.company_intelligence?.recruiter_email_domain ?? null,
    application_stage: result.application_stage ?? 'Saved',
    application_date: result.application_date ?? null,
    application_notes: result.application_notes ?? '',
  };

  let offerRes = await client.from('offers').insert(extendedOfferPayload).select('id').single();
  if (offerRes.error && isMissingSchemaColumnError(offerRes.error.message)) {
    offerRes = await client.from('offers').insert(baseOfferPayload).select('id').single();
  }

  if (offerRes.error || !offerRes.data) {
    throw new Error(offerRes.error?.message || 'Failed to save redacted offer record.');
  }

  const offerRow = offerRes.data;

  const baseAnalysisPayload = {
    offer_id: offerRow.id,
    assessment_status: result.assessment_status,
    risk_score: Math.min(100, Math.max(0, Math.round(result.risk_score))),
    risk_level: result.risk_level,
    summary: result.summary ?? '',
    flags: Array.isArray(result.flags) ? result.flags : [],
    positive_observations: Array.isArray(result.positive_observations)
      ? result.positive_observations
      : [],
    critical_warnings: Array.isArray(result.critical_warnings) ? result.critical_warnings : [],
    recommendations: Array.isArray(result.recommendations) ? result.recommendations : [],
  };

  const extendedAnalysisPayload = {
    ...baseAnalysisPayload,
    company_intelligence: result.company_intelligence ?? {},
    offer_metadata: result.offer_metadata ?? {},
    explainable_highlights: Array.isArray(result.explainable_highlights)
      ? result.explainable_highlights
      : [],
  };

  let analysisRes = await client
    .from('analyses')
    .insert(extendedAnalysisPayload)
    .select('id')
    .single();

  if (analysisRes.error && isMissingSchemaColumnError(analysisRes.error.message)) {
    analysisRes = await client.from('analyses').insert(baseAnalysisPayload).select('id').single();
  }

  if (analysisRes.error || !analysisRes.data) {
    await client.from('offers').delete().eq('id', offerRow.id);
    throw new Error(analysisRes.error?.message || 'Failed to save analysis record.');
  }

  return {
    offerId: offerRow.id as string,
    analysisId: analysisRes.data.id as string,
  };
}

interface OfferJoinRow {
  id: string;
  user_id: string;
  source_type: SourceType;
  company_name: string | null;
  role_title: string | null;
  redacted_text: string;
  company_website?: string | null;
  recruiter_email_domain?: string | null;
  application_stage?: ApplicationStage | null;
  application_date?: string | null;
  application_notes?: string | null;
  updated_at?: string | null;
}

interface RawAnalysisQueryRow {
  id: string;
  offer_id: string;
  assessment_status: 'completed' | 'inconclusive';
  risk_score: number;
  risk_level: RiskLevel;
  summary: string;
  flags: DetectedIndicator[];
  positive_observations: PositiveObservation[];
  critical_warnings: CriticalWarning[];
  recommendations: string[];
  company_intelligence?: CompanyIntelligence | null;
  offer_metadata?: OfferMetadata | null;
  explainable_highlights?: ExplainableHighlight[] | null;
  created_at: string;
  offers: OfferJoinRow | OfferJoinRow[] | null;
}

function mapRowToSavedRecord(
  row: RawAnalysisQueryRow,
  overrides: Record<string, LocalTrackerOverride>
): SavedAssessmentRecord | null {
  const offer = Array.isArray(row.offers) ? row.offers[0] : row.offers;
  if (!offer) return null;

  const flags = Array.isArray(row.flags) ? row.flags : [];
  const positive_observations = Array.isArray(row.positive_observations)
    ? row.positive_observations
    : [];

  const hydrated = hydrateAssessmentIntelligence({
    redacted_text: offer.redacted_text,
    company_name: offer.company_name,
    flags,
    positive_observations,
    company_intelligence: row.company_intelligence,
    offer_metadata: row.offer_metadata,
    explainable_highlights: row.explainable_highlights,
  });

  const localOverride = overrides[offer.id];

  return {
    id: row.id,
    offer_id: row.offer_id,
    user_id: offer.user_id,
    source_type: offer.source_type,
    company_name: offer.company_name,
    role_title: offer.role_title,
    company_website: offer.company_website ?? hydrated.company_intelligence.company_website,
    recruiter_email_domain:
      offer.recruiter_email_domain ?? hydrated.company_intelligence.recruiter_email_domain,
    application_stage: localOverride?.application_stage ?? offer.application_stage ?? 'Saved',
    application_date:
      localOverride !== undefined ? localOverride.application_date : offer.application_date ?? null,
    application_notes:
      localOverride !== undefined ? localOverride.application_notes : offer.application_notes ?? '',
    updated_at: localOverride?.updated_at ?? offer.updated_at ?? row.created_at,
    redacted_text: offer.redacted_text,
    assessment_status: row.assessment_status,
    risk_score: row.risk_score,
    risk_level: row.risk_level,
    summary: row.summary,
    flags,
    positive_observations,
    critical_warnings: Array.isArray(row.critical_warnings) ? row.critical_warnings : [],
    recommendations: Array.isArray(row.recommendations) ? row.recommendations : [],
    ...hydrated,
    created_at: row.created_at,
  };
}

const EXTENDED_SELECT = `
  id,
  offer_id,
  assessment_status,
  risk_score,
  risk_level,
  summary,
  flags,
  positive_observations,
  critical_warnings,
  recommendations,
  company_intelligence,
  offer_metadata,
  explainable_highlights,
  created_at,
  offers!inner (
    id,
    user_id,
    source_type,
    company_name,
    role_title,
    company_website,
    recruiter_email_domain,
    application_stage,
    application_date,
    application_notes,
    updated_at,
    redacted_text
  )
`;

const LEGACY_SELECT = `
  id,
  offer_id,
  assessment_status,
  risk_score,
  risk_level,
  summary,
  flags,
  positive_observations,
  critical_warnings,
  recommendations,
  created_at,
  offers!inner (
    id,
    user_id,
    source_type,
    company_name,
    role_title,
    redacted_text
  )
`;

export async function fetchUserAssessments(): Promise<SavedAssessmentRecord[]> {
  const client = getSupabaseClient();
  const extendedRes = await client
    .from('analyses')
    .select(EXTENDED_SELECT)
    .order('created_at', { ascending: false });

  let rawRows: unknown = extendedRes.data;
  let queryError = extendedRes.error;

  if (queryError && isMissingSchemaColumnError(queryError.message)) {
    const legacyRes = await client
      .from('analyses')
      .select(LEGACY_SELECT)
      .order('created_at', { ascending: false });
    rawRows = legacyRes.data;
    queryError = legacyRes.error;
  }

  if (queryError) {
    throw new Error(queryError.message);
  }

  const overrides = readLocalTrackerOverrides();
  return ((rawRows ?? []) as RawAnalysisQueryRow[])
    .map((row) => mapRowToSavedRecord(row, overrides))
    .filter((item): item is SavedAssessmentRecord => item !== null);
}

export async function fetchAssessmentById(
  analysisId: string
): Promise<SavedAssessmentRecord | null> {
  const client = getSupabaseClient();
  const extendedRes = await client
    .from('analyses')
    .select(EXTENDED_SELECT)
    .eq('id', analysisId)
    .maybeSingle();

  let rawRow: unknown = extendedRes.data;
  let queryError = extendedRes.error;

  if (queryError && isMissingSchemaColumnError(queryError.message)) {
    const legacyRes = await client
      .from('analyses')
      .select(LEGACY_SELECT)
      .eq('id', analysisId)
      .maybeSingle();
    rawRow = legacyRes.data;
    queryError = legacyRes.error;
  }

  if (queryError) {
    throw new Error(queryError.message);
  }
  if (!rawRow) return null;
  const overrides = readLocalTrackerOverrides();
  return mapRowToSavedRecord(rawRow as RawAnalysisQueryRow, overrides);
}

export async function updateOfferApplicationTracking(
  offerId: string,
  updates: {
    application_stage: ApplicationStage;
    application_date: string | null;
    application_notes: string;
  }
): Promise<{ persistedToCloud: boolean }> {
  const nowIso = new Date().toISOString();
  writeLocalTrackerOverride(offerId, {
    ...updates,
    updated_at: nowIso,
  });

  if (!isSupabaseConfigured) {
    return { persistedToCloud: false };
  }

  const client = getSupabaseClient();
  const { error } = await client
    .from('offers')
    .update({
      application_stage: updates.application_stage,
      application_date: updates.application_date || null,
      application_notes: updates.application_notes,
      updated_at: nowIso,
    })
    .eq('id', offerId);

  if (error) {
    if (isMissingSchemaColumnError(error.message) || /policy|row-level security/i.test(error.message)) {
      return { persistedToCloud: false };
    }
    throw new Error(error.message);
  }

  return { persistedToCloud: true };
}

export async function createManualTrackedOffer(input: {
  userId: string;
  company_name: string;
  role_title: string;
  company_website?: string;
  application_stage: ApplicationStage;
  application_date: string | null;
  application_notes: string;
}): Promise<SavedAssessmentRecord> {
  const placeholderText = `Tracked internship application for ${input.role_title} at ${input.company_name}.${
    input.company_website ? ` Website: ${input.company_website}.` : ''
  }`;
  const assessment: AnalysisResult = {
    assessment_status: 'inconclusive',
    risk_score: 0,
    risk_level: 'Inconclusive',
    summary:
      'Added directly to the Application Tracker without offer text analysis. Paste the offer letter in Analyze Offer to run a full verification check.',
    company_name: input.company_name.trim(),
    role_title: input.role_title.trim(),
    flags: [],
    evidence: [],
    positive_observations: [],
    recommendations: [],
    critical_warnings: [],
    company_intelligence: extractCompanyIntelligence(
      placeholderText,
      input.company_name.trim(),
      input.company_website?.trim() || null
    ),
    offer_metadata: extractOfferMetadata(placeholderText, []),
    explainable_highlights: [],
    redacted_text: placeholderText,
    source_type: 'text',
    disclaimer:
      'This assessment identifies potential warning signs and does not confirm whether an employer or internship offer is genuine. Always verify independently.',
    application_stage: input.application_stage,
    application_date: input.application_date,
    application_notes: input.application_notes,
  };

  const { offerId, analysisId } = await saveAssessmentToDatabase(assessment, input.userId);
  writeLocalTrackerOverride(offerId, {
    application_stage: input.application_stage,
    application_date: input.application_date,
    application_notes: input.application_notes,
    updated_at: new Date().toISOString(),
  });

  return {
    id: analysisId,
    offer_id: offerId,
    user_id: input.userId,
    source_type: 'text',
    company_name: assessment.company_name ?? null,
    role_title: assessment.role_title ?? null,
    company_website: input.company_website?.trim() || null,
    recruiter_email_domain: null,
    application_stage: input.application_stage,
    application_date: input.application_date,
    application_notes: input.application_notes,
    redacted_text: placeholderText,
    assessment_status: 'inconclusive',
    risk_score: 0,
    risk_level: 'Inconclusive',
    summary: assessment.summary,
    flags: [],
    positive_observations: [],
    critical_warnings: [],
    recommendations: [],
    company_intelligence: assessment.company_intelligence,
    offer_metadata: assessment.offer_metadata,
    explainable_highlights: [],
    created_at: new Date().toISOString(),
  };
}

/**
 * Deletes the parent offer row. Foreign key ON DELETE CASCADE removes the linked analysis row.
 */
export async function deleteAssessmentByOfferId(offerId: string): Promise<void> {
  const client = getSupabaseClient();
  const { error } = await client.from('offers').delete().eq('id', offerId);
  if (error) {
    throw new Error(error.message);
  }
}
