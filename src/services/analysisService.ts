import { getSupabaseClient, isSupabaseConfigured, supabaseConfig } from '@/lib/supabase';
import { runLocalDemoAnalysis } from '@/services/demoAnalyzer';
import type {
  AnalysisResult,
  DetectedIndicator,
  PositiveObservation,
  CriticalWarning,
  RiskLevel,
  SavedAssessmentRecord,
  SourceType,
} from '@/types/assessment';

const forceDemoMode = import.meta.env.VITE_USE_DEMO_ANALYZER === 'true';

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

  return {
    ...(payload as AnalysisResult),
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

  const { data: offerRow, error: offerError } = await client
    .from('offers')
    .insert({
      user_id: ownerId,
      source_type: result.source_type,
      company_name: result.company_name ?? null,
      role_title: result.role_title ?? null,
      redacted_text: result.redacted_text,
    })
    .select('id')
    .single();

  if (offerError || !offerRow) {
    throw new Error(offerError?.message || 'Failed to save redacted offer record.');
  }

  const { data: analysisRow, error: analysisError } = await client
    .from('analyses')
    .insert({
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
    })
    .select('id')
    .single();

  if (analysisError || !analysisRow) {
    // Clean up orphaned offer if analysis insert fails
    await client.from('offers').delete().eq('id', offerRow.id);
    throw new Error(analysisError?.message || 'Failed to save analysis record.');
  }

  return {
    offerId: offerRow.id as string,
    analysisId: analysisRow.id as string,
  };
}

interface OfferJoinRow {
  id: string;
  user_id: string;
  source_type: SourceType;
  company_name: string | null;
  role_title: string | null;
  redacted_text: string;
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
  created_at: string;
  offers: OfferJoinRow | OfferJoinRow[] | null;
}

function mapRowToSavedRecord(row: RawAnalysisQueryRow): SavedAssessmentRecord | null {
  const offer = Array.isArray(row.offers) ? row.offers[0] : row.offers;
  if (!offer) return null;
  return {
    id: row.id,
    offer_id: row.offer_id,
    user_id: offer.user_id,
    source_type: offer.source_type,
    company_name: offer.company_name,
    role_title: offer.role_title,
    redacted_text: offer.redacted_text,
    assessment_status: row.assessment_status,
    risk_score: row.risk_score,
    risk_level: row.risk_level,
    summary: row.summary,
    flags: Array.isArray(row.flags) ? row.flags : [],
    positive_observations: Array.isArray(row.positive_observations)
      ? row.positive_observations
      : [],
    critical_warnings: Array.isArray(row.critical_warnings) ? row.critical_warnings : [],
    recommendations: Array.isArray(row.recommendations) ? row.recommendations : [],
    created_at: row.created_at,
  };
}

export async function fetchUserAssessments(): Promise<SavedAssessmentRecord[]> {
  const client = getSupabaseClient();
  const { data, error } = await client
    .from('analyses')
    .select(
      `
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
    `
    )
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return ((data ?? []) as unknown as RawAnalysisQueryRow[])
    .map(mapRowToSavedRecord)
    .filter((item): item is SavedAssessmentRecord => item !== null);
}

export async function fetchAssessmentById(
  analysisId: string
): Promise<SavedAssessmentRecord | null> {
  const client = getSupabaseClient();
  const { data, error } = await client
    .from('analyses')
    .select(
      `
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
    `
    )
    .eq('id', analysisId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }
  if (!data) return null;
  return mapRowToSavedRecord(data as unknown as RawAnalysisQueryRow);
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

