export type SourceType = 'text' | 'pdf' | 'screenshot';

export type IndicatorId =
  | 'upfront_fee'
  | 'otp_or_banking'
  | 'implausible_stipend'
  | 'no_assessment'
  | 'urgency_pressure'
  | 'personal_email'
  | 'vague_role';

export type RiskLevel =
  | 'Low Observed Risk'
  | 'Elevated Risk'
  | 'High Risk'
  | 'Inconclusive';

export type AssessmentStatus = 'completed' | 'inconclusive';

export type EvidenceConfidence = 'high' | 'medium' | 'low';

export interface IndicatorDefinition {
  id: IndicatorId;
  name: string;
  points: number;
  critical: boolean;
  defaultRecommendation: string;
}

export const INDICATOR_ALLOWLIST: Record<IndicatorId, IndicatorDefinition> = {
  upfront_fee: {
    id: 'upfront_fee',
    name: 'Upfront fee request',
    points: 25,
    critical: true,
    defaultRecommendation:
      'Do not pay registration, training, onboarding, laptop deposit, or certificate fees before independently verifying the employer through official corporate channels.',
  },
  otp_or_banking: {
    id: 'otp_or_banking',
    name: 'OTP or banking credential request',
    points: 25,
    critical: true,
    defaultRecommendation:
      'Never share one-time passwords (OTPs), UPI PINs, net-banking credentials, CVV numbers, or full bank login details with any recruiter.',
  },
  implausible_stipend: {
    id: 'implausible_stipend',
    name: 'Implausible stipend',
    points: 15,
    critical: false,
    defaultRecommendation:
      'Benchmark the promised compensation against typical industry internship stipends for the same role, location, and company size.',
  },
  no_assessment: {
    id: 'no_assessment',
    name: 'No assessment',
    points: 10,
    critical: false,
    defaultRecommendation:
      'Legitimate internships almost always include an interview, technical screen, or portfolio review. Ask for a formal interview with a named hiring manager.',
  },
  urgency_pressure: {
    id: 'urgency_pressure',
    name: 'Urgency or pressure',
    points: 10,
    critical: false,
    defaultRecommendation:
      'Take time to verify the offer independently. Artificial countdowns or immediate payment deadlines are common pressure tactics.',
  },
  personal_email: {
    id: 'personal_email',
    name: 'Personal email',
    points: 10,
    critical: false,
    defaultRecommendation:
      'Verify that the recruiter can be reached via an official corporate domain email listed on the company website rather than free webmail.',
  },
  vague_role: {
    id: 'vague_role',
    name: 'Vague role',
    points: 5,
    critical: false,
    defaultRecommendation:
      'Request a clear written description of daily responsibilities, reporting manager, team, duration, and deliverables before accepting.',
  },
};

export const VALID_INDICATOR_IDS = Object.keys(INDICATOR_ALLOWLIST) as IndicatorId[];

export const MANDATORY_DISCLAIMER =
  'This assessment identifies potential warning signs and does not confirm whether an employer or internship offer is genuine. Always verify independently.';

export const STANDARD_RECOMMENDATIONS: string[] = [
  'Find the company’s official website independently using a search engine rather than links inside the message.',
  'Contact the employer using independently sourced corporate phone numbers or official career portal emails.',
  'Verify the recruiter’s identity and employment through official company channels or LinkedIn company pages.',
  'Never share OTPs, banking passwords, card CVVs, or sensitive identity documents during initial offer outreach.',
  'Avoid paying registration, training, security deposit, or processing fees without independent verification.',
];

export interface RawGeminiFlag {
  indicator_id: string;
  detected: boolean;
  evidence_excerpt: string;
  explanation: string;
  recommended_action: string;
  confidence: string;
}

export interface RawGeminiObservation {
  title: string;
  evidence_excerpt?: string;
  detail: string;
}

export interface RawGeminiAnalysis {
  company_name?: string | null;
  role_title?: string | null;
  summary?: string;
  sufficient_information?: boolean;
  flags?: RawGeminiFlag[];
  positive_observations?: RawGeminiObservation[];
}

export interface ValidatedFlag {
  indicator_id: IndicatorId;
  name: string;
  points: number;
  detected: true;
  evidence_excerpt: string;
  explanation: string;
  recommended_action: string;
  confidence: EvidenceConfidence;
  critical: boolean;
}

export interface CriticalWarning {
  indicator_id: IndicatorId;
  title: string;
  message: string;
  evidence_excerpt: string;
}

export interface PositiveObservation {
  title: string;
  evidence_excerpt?: string;
  detail: string;
}

export interface FinalAssessment {
  assessment_status: AssessmentStatus;
  risk_score: number;
  risk_level: RiskLevel;
  summary: string;
  company_name: string | null;
  role_title: string | null;
  flags: ValidatedFlag[];
  evidence: string[];
  positive_observations: PositiveObservation[];
  recommendations: string[];
  critical_warnings: CriticalWarning[];
  redacted_text: string;
  source_type: SourceType;
  disclaimer: string;
}

export function normalizeOfferText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Redacts personal identifiers (phone numbers, financial account numbers,
 * Aadhaar/SSN-like patterns, email local-parts) before storage and AI analysis
 * while preserving email domains (e.g. @gmail.com) for risk evaluation.
 */
export function redactSensitiveInfo(normalizedText: string): string {
  let text = normalizedText;

  // Preserve email domain while redacting local part
  text = text.replace(
    /\b([A-Za-z0-9._%+-]{1,64})@([A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g,
    '[redacted-email]@$2'
  );

  // Redact explicit SSN / Aadhaar / PAN / Bank Account / Card numbers preceded by banking keywords first
  text = text.replace(
    /\b(a\/c|account|acct|iban|card|upi|ifsc)\s*(?:no\.?|number|#|:)?\s*[A-Z0-9-]{6,22}\b/gi,
    '$1 [REDACTED_FINANCIAL_REF]'
  );

  // Redact 12-16 digit ID / card numbers
  text = text.replace(
    /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}(?:[\s-]?\d{4})?\b/g,
    '[REDACTED_ID_NUMBER]'
  );

  // Redact phone numbers (10-15 digits across standard international/local formats)
  text = text.replace(
    /(?<!\d)(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{2,5}\)?[\s.-]?)\d{3,5}[\s.-]?\d{4,5}(?!\d)/g,
    (match) => {
      const digitsOnly = match.replace(/\D/g, '');
      if (digitsOnly.length >= 10 && digitsOnly.length <= 15) {
        return '[REDACTED_PHONE]';
      }
      return match;
    }
  );

  return text;
}

export function isInsufficientInput(text: string): boolean {
  const normalized = normalizeOfferText(text);
  if (normalized.length < 45) return true;
  const words = normalized.split(/\s+/).filter((w) => /[a-zA-Z0-9]/.test(w));
  if (words.length < 8) return true;
  const alphaWords = new Set(
    words
      .map((w) => w.toLowerCase().replace(/[^a-z]/g, ''))
      .filter((w) => w.length >= 2)
  );
  if (alphaWords.size < 5) return true;
  return false;
}

export function canonicalizeForMatch(value: string): string {
  return value
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/^["'`.\s]+|["'`.\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .trim();
}

export function verifyEvidenceExcerpt(
  sourceText: string,
  excerpt: string | undefined | null
): boolean {
  if (!excerpt || typeof excerpt !== 'string') return false;
  const canonicalExcerpt = canonicalizeForMatch(excerpt);
  if (canonicalExcerpt.length < 4) return false;
  const canonicalSource = canonicalizeForMatch(sourceText);
  if (canonicalSource.includes(canonicalExcerpt)) {
    return true;
  }

  // Secondary check: strip minor punctuation differences while preserving exact word sequence
  const stripPunct = (s: string) =>
    s
      .replace(/[,:;!?()[\]]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const punctFreeExcerpt = stripPunct(canonicalExcerpt);
  const punctFreeSource = stripPunct(canonicalSource);
  return punctFreeExcerpt.length >= 4 && punctFreeSource.includes(punctFreeExcerpt);
}

export function classifyRiskLevel(score: number): Exclude<RiskLevel, 'Inconclusive'> {
  if (score >= 60) return 'High Risk';
  if (score >= 30) return 'Elevated Risk';
  return 'Low Observed Risk';
}

function normalizeConfidence(value: string | undefined): EvidenceConfidence {
  const lower = (value ?? '').toLowerCase().trim();
  if (lower === 'high' || lower === 'medium' || lower === 'low') {
    return lower;
  }
  return 'medium';
}

function buildCriticalWarning(flag: ValidatedFlag): CriticalWarning {
  if (flag.indicator_id === 'upfront_fee') {
    return {
      indicator_id: 'upfront_fee',
      title: 'Critical Warning: Upfront Payment or Fee Detected',
      message:
        'This message references an upfront registration, training, deposit, or processing payment. Legitimate internships typically do not require candidates to pay fees to get hired.',
      evidence_excerpt: flag.evidence_excerpt,
    };
  }
  return {
    indicator_id: 'otp_or_banking',
    title: 'Critical Warning: OTP or Banking Credential Request Detected',
    message:
      'This message asks for sensitive authentication codes (OTP), banking logins, or financial credentials. Never share OTPs, PINs, or private banking access.',
    evidence_excerpt: flag.evidence_excerpt,
  };
}

export function createInconclusiveAssessment(
  redactedText: string,
  sourceType: SourceType,
  reason?: string
): FinalAssessment {
  return {
    assessment_status: 'inconclusive',
    risk_score: 0,
    risk_level: 'Inconclusive',
    summary:
      reason ||
      'The submitted text does not contain enough internship offer details to perform a reliable indicator assessment. Paste the full offer message, email, or document text and run the check again.',
    company_name: null,
    role_title: null,
    flags: [],
    evidence: [],
    positive_observations: [],
    recommendations: STANDARD_RECOMMENDATIONS,
    critical_warnings: [],
    redacted_text: redactedText,
    source_type: sourceType,
    disclaimer: MANDATORY_DISCLAIMER,
  };
}

/**
 * Deterministic scoring and evidence-validation pipeline.
 * - Validates indicator IDs against fixed allowlist.
 * - Verifies every supporting excerpt exists in the redacted submitted text.
 * - Deduplicates repeated indicator IDs so they are counted only once.
 * - Computes score strictly from backend point weights (max 100).
 */
export function scoreAndValidateAnalysis(
  rawAnalysis: RawGeminiAnalysis,
  redactedText: string,
  sourceType: SourceType
): FinalAssessment {
  if (isInsufficientInput(redactedText) || rawAnalysis.sufficient_information === false) {
    return createInconclusiveAssessment(redactedText, sourceType);
  }

  const seenIndicators = new Set<IndicatorId>();
  const validatedFlags: ValidatedFlag[] = [];
  const criticalWarnings: CriticalWarning[] = [];

  for (const candidate of rawAnalysis.flags ?? []) {
    if (!candidate || candidate.detected !== true) continue;

    const id = candidate.indicator_id as IndicatorId;
    if (!Object.prototype.hasOwnProperty.call(INDICATOR_ALLOWLIST, id)) {
      continue;
    }

    if (seenIndicators.has(id)) {
      continue;
    }

    if (!verifyEvidenceExcerpt(redactedText, candidate.evidence_excerpt)) {
      continue;
    }

    const definition = INDICATOR_ALLOWLIST[id];
    seenIndicators.add(id);

    const validatedFlag: ValidatedFlag = {
      indicator_id: id,
      name: definition.name,
      points: definition.points,
      detected: true,
      evidence_excerpt: candidate.evidence_excerpt.trim(),
      explanation:
        (candidate.explanation ?? '').trim() ||
        `Potential "${definition.name}" indicator observed in the submitted text.`,
      recommended_action:
        (candidate.recommended_action ?? '').trim() || definition.defaultRecommendation,
      confidence: normalizeConfidence(candidate.confidence),
      critical: definition.critical,
    };

    validatedFlags.push(validatedFlag);

    if (definition.critical) {
      criticalWarnings.push(buildCriticalWarning(validatedFlag));
    }
  }

  const rawScore = validatedFlags.reduce((sum, item) => sum + item.points, 0);
  const riskScore = Math.min(100, Math.max(0, rawScore));
  const riskLevel = classifyRiskLevel(riskScore);

  const positiveObservations: PositiveObservation[] = [];
  for (const obs of rawAnalysis.positive_observations ?? []) {
    if (!obs || !obs.title || !obs.detail) continue;
    const excerptValid = obs.evidence_excerpt
      ? verifyEvidenceExcerpt(redactedText, obs.evidence_excerpt)
      : false;
    positiveObservations.push({
      title: obs.title.trim(),
      detail: obs.detail.trim(),
      ...(excerptValid && obs.evidence_excerpt
        ? { evidence_excerpt: obs.evidence_excerpt.trim() }
        : {}),
    });
  }

  const recommendationSet = new Set<string>();
  for (const flag of validatedFlags) {
    recommendationSet.add(flag.recommended_action);
  }
  for (const rec of STANDARD_RECOMMENDATIONS) {
    recommendationSet.add(rec);
  }

  const summary =
    (rawAnalysis.summary ?? '').trim() ||
    `Detected ${validatedFlags.length} evidence-backed warning indicator${validatedFlags.length === 1 ? '' : 's'} with a deterministic score of ${riskScore}/100 (${riskLevel}).`;

  return {
    assessment_status: 'completed',
    risk_score: riskScore,
    risk_level: riskLevel,
    summary,
    company_name: rawAnalysis.company_name ? rawAnalysis.company_name.trim() : null,
    role_title: rawAnalysis.role_title ? rawAnalysis.role_title.trim() : null,
    flags: validatedFlags,
    evidence: validatedFlags.map((f) => f.evidence_excerpt),
    positive_observations: positiveObservations,
    recommendations: Array.from(recommendationSet),
    critical_warnings: criticalWarnings,
    redacted_text: redactedText,
    source_type: sourceType,
    disclaimer: MANDATORY_DISCLAIMER,
  };
}
