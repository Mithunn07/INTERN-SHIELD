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

export type DomainConsistencyStatus =
  | 'consistent'
  | 'personal_webmail'
  | 'domain_mismatch'
  | 'insufficient_data';

export type EmailDomainType = 'corporate' | 'free_webmail' | 'disposable' | 'unknown';

export type WorkMode = 'Remote' | 'Hybrid' | 'On-site' | 'Unspecified';

export type HighlightSeverity = 'critical' | 'high' | 'medium' | 'low';

export type EpistemicSource = 'ai_observation' | 'verified_fact';

export interface CompanyIntelligence {
  company_name: string | null;
  company_website: string | null;
  website_domain: string | null;
  recruiter_email_domain: string | null;
  email_domain_type: EmailDomainType;
  domain_consistency: DomainConsistencyStatus;
  consistency_summary: string;
  dns_mx_verified?: boolean | null;
  website_reachable?: boolean | null;
  verifiable_evidence: string[];
  unverified_details: string[];
}

export interface OfferMetadata {
  stipend_display: string;
  stipend_monthly_value: number | null;
  stipend_currency: string | null;
  duration: string;
  duration_weeks: number | null;
  workload: string;
  work_mode: WorkMode;
  learning_opportunities: string[];
}

export interface ExplainableHighlight {
  id: string;
  sentence: string;
  indicator_id?: IndicatorId;
  indicator_name: string;
  severity: HighlightSeverity;
  why_flagged: string;
  verification_steps: string[];
  epistemic_source: EpistemicSource;
}

export interface IndicatorDefinition {
  id: IndicatorId;
  name: string;
  points: number;
  critical: boolean;
  defaultRecommendation: string;
  verificationSteps: string[];
}

export const INDICATOR_ALLOWLIST: Record<IndicatorId, IndicatorDefinition> = {
  upfront_fee: {
    id: 'upfront_fee',
    name: 'Upfront fee request',
    points: 25,
    critical: true,
    defaultRecommendation:
      'Do not pay registration, training, onboarding, laptop deposit, or certificate fees before independently verifying the employer through official corporate channels.',
    verificationSteps: [
      'Confirm whether the organization is registered and check its official careers portal for any stated fees.',
      'Contact the company via an independently searched phone number or official HR domain.',
      'Decline any payment request made via personal UPI, QR codes, or gift cards.',
    ],
  },
  otp_or_banking: {
    id: 'otp_or_banking',
    name: 'OTP or banking credential request',
    points: 25,
    critical: true,
    defaultRecommendation:
      'Never share one-time passwords (OTPs), UPI PINs, net-banking credentials, CVV numbers, or full bank login details with any recruiter.',
    verificationSteps: [
      'Stop sharing authentication codes or banking credentials immediately.',
      'If an OTP or banking detail was already shared, contact your bank fraud desk and change passwords.',
      'Verify payroll onboarding only after signing an official contract through verified HR channels.',
    ],
  },
  implausible_stipend: {
    id: 'implausible_stipend',
    name: 'Implausible stipend',
    points: 15,
    critical: false,
    defaultRecommendation:
      'Benchmark the promised compensation against typical industry internship stipends for the same role, location, and company size.',
    verificationSteps: [
      'Compare the offered stipend against Glassdoor, Levels.fyi, or university placement averages.',
      'Ask for a written offer breakdown specifying currency, payout schedule, and tax deductions.',
      'Be cautious if high pay is paired with minimal daily hours or zero required skills.',
    ],
  },
  no_assessment: {
    id: 'no_assessment',
    name: 'No assessment',
    points: 10,
    critical: false,
    defaultRecommendation:
      'Legitimate internships almost always include an interview, technical screen, or portfolio review. Ask for a formal interview with a named hiring manager.',
    verificationSteps: [
      'Request a live video interview with your prospective manager or engineering/team lead.',
      'Verify the interviewer’s name and role on the company’s official LinkedIn page.',
      'Confirm how your application was shortlisted if you never submitted one.',
    ],
  },
  urgency_pressure: {
    id: 'urgency_pressure',
    name: 'Urgency or pressure',
    points: 10,
    critical: false,
    defaultRecommendation:
      'Take time to verify the offer independently. Artificial countdowns or immediate payment deadlines are common pressure tactics.',
    verificationSteps: [
      'Ask for a standard 3–7 business day decision window to review terms.',
      'Notice whether urgency is tied to a fee payment or credential submission.',
      'Consult your university career services before replying under a short countdown.',
    ],
  },
  personal_email: {
    id: 'personal_email',
    name: 'Personal email',
    points: 10,
    critical: false,
    defaultRecommendation:
      'Verify that the recruiter can be reached via an official corporate domain email listed on the company website rather than free webmail.',
    verificationSteps: [
      'Search the company’s official website independently to confirm its genuine domain.',
      'Ask the recruiter to reply from their official @company-domain email address.',
      'Inspect the email headers (SPF/DKIM/DMARC) if you received this offer via email.',
    ],
  },
  vague_role: {
    id: 'vague_role',
    name: 'Vague role',
    points: 5,
    critical: false,
    defaultRecommendation:
      'Request a clear written description of daily responsibilities, reporting manager, team, duration, and deliverables before accepting.',
    verificationSteps: [
      'Request a formal job description listing tech stack, deliverables, and mentor name.',
      'Confirm internship duration, weekly hours, and evaluation criteria in writing.',
      'Watch out for generic "easy tasks" or commission-only recruitment pitches.',
    ],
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

const FREE_WEBMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.in',
  'yahoo.co.uk',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'icloud.com',
  'me.com',
  'proton.me',
  'protonmail.com',
  'rediffmail.com',
  'aol.com',
  'gmx.com',
]);

const DISPOSABLE_EMAIL_DOMAINS = new Set([
  'mailinator.com',
  'tempmail.com',
  '10minutemail.com',
  'guerrillamail.com',
  'yopmail.com',
  'sharklasers.com',
  'throwawaymail.com',
  'trashmail.com',
]);

const URL_SHORTENER_DOMAINS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'rb.gy',
  'shorturl.at',
  'cutt.ly',
  'is.gd',
  'ow.ly',
  'wa.me',
]);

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

export interface RawGeminiOfferMetadata {
  stipend_display?: string | null;
  duration?: string | null;
  workload?: string | null;
  work_mode?: string | null;
  learning_opportunities?: string[];
}

export interface RawGeminiAnalysis {
  company_name?: string | null;
  role_title?: string | null;
  company_website?: string | null;
  recruiter_email_domain?: string | null;
  offer_metadata?: RawGeminiOfferMetadata | null;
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

export interface ExternalVerificationSignals {
  dns_mx_verified?: boolean | null;
  website_reachable?: boolean | null;
  checked_domain?: string | null;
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
  company_intelligence: CompanyIntelligence;
  offer_metadata: OfferMetadata;
  explainable_highlights: ExplainableHighlight[];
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

function normalizeDomain(raw: string): string | null {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .split('?')[0]
    .split('#')[0]
    .replace(/\.+$/, '');
  if (!/^[a-z0-9.-]+\.[a-z]{2,63}$/.test(cleaned)) {
    return null;
  }
  return cleaned;
}

function getRegistrableRoot(domain: string): string {
  const parts = domain.split('.').filter(Boolean);
  if (parts.length <= 2) return domain;
  const lastTwo = parts.slice(-2).join('.');
  const commonMultiTlds = new Set(['co.in', 'co.uk', 'com.au', 'org.in', 'ac.in', 'edu.in']);
  if (commonMultiTlds.has(lastTwo) && parts.length >= 3) {
    return parts.slice(-3).join('.');
  }
  return lastTwo;
}

function classifyEmailDomain(domain: string | null): EmailDomainType {
  if (!domain) return 'unknown';
  const normalized = domain.toLowerCase();
  if (DISPOSABLE_EMAIL_DOMAINS.has(normalized)) return 'disposable';
  if (FREE_WEBMAIL_DOMAINS.has(normalized)) return 'free_webmail';
  return 'corporate';
}

function inferCompanySlug(companyName: string | null): string {
  if (!companyName) return '';
  return companyName
    .toLowerCase()
    .replace(/\b(?:inc|llc|ltd|limited|pvt|private|corp|corporation|solutions|technologies|systems|ventures|labs|group)\b/g, '')
    .replace(/[^a-z0-9]/g, '');
}

export function extractCompanyIntelligence(
  redactedText: string,
  companyName: string | null,
  rawWebsite?: string | null,
  rawEmailDomain?: string | null,
  externalSignals?: ExternalVerificationSignals
): CompanyIntelligence {
  // 1. Extract email domain from redacted text (or fallback to validated rawEmailDomain)
  const emailMatch = redactedText.match(
    /(?:\[redacted-email\]|[A-Za-z0-9._%+-]+)@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/i
  );
  const extractedEmailDomain = emailMatch?.[1] ? normalizeDomain(emailMatch[1]) : null;
  const fallbackEmailDomain = rawEmailDomain ? normalizeDomain(rawEmailDomain) : null;
  const recruiterEmailDomain = extractedEmailDomain || fallbackEmailDomain;
  const emailDomainType = classifyEmailDomain(recruiterEmailDomain);

  // 2. Extract URLs / websites from redacted text
  const urlMatches = redactedText.match(
    /(?:https?:\/\/|www\.)[A-Za-z0-9.-]+\.[A-Za-z]{2,}(?:\/[^\s),;]*)?/gi
  ) ?? [];

  let companyWebsite: string | null = null;
  let websiteDomain: string | null = null;
  const shortenersFound: string[] = [];

  for (const candidateUrl of urlMatches) {
    const cleanUrl = candidateUrl.replace(/[.,;!?)]+$/, '');
    const domain = normalizeDomain(cleanUrl);
    if (!domain) continue;
    if (URL_SHORTENER_DOMAINS.has(domain)) {
      shortenersFound.push(domain);
      continue;
    }
    if (!companyWebsite) {
      companyWebsite = cleanUrl.startsWith('http') ? cleanUrl : `https://${cleanUrl}`;
      websiteDomain = domain;
    }
  }

  if (!websiteDomain && rawWebsite) {
    const candidateDom = normalizeDomain(rawWebsite);
    if (candidateDom && !URL_SHORTENER_DOMAINS.has(candidateDom)) {
      websiteDomain = candidateDom;
      companyWebsite = rawWebsite.startsWith('http') ? rawWebsite : `https://${candidateDom}`;
    }
  }

  // 3. Domain consistency evaluation
  let domainConsistency: DomainConsistencyStatus = 'insufficient_data';
  let consistencySummary =
    'Not enough domain or website details appeared in the offer text to check domain consistency.';

  const emailRoot = recruiterEmailDomain ? getRegistrableRoot(recruiterEmailDomain) : null;
  const webRoot = websiteDomain ? getRegistrableRoot(websiteDomain) : null;
  const companySlug = inferCompanySlug(companyName);

  if (emailDomainType === 'free_webmail' || emailDomainType === 'disposable') {
    domainConsistency = 'personal_webmail';
    consistencySummary =
      emailDomainType === 'disposable'
        ? `Recruiter uses a disposable email domain (${recruiterEmailDomain}), which is a strong red flag for impersonation.`
        : `Recruiter outreach uses free personal webmail (@${recruiterEmailDomain}) instead of an official corporate domain.`;
  } else if (emailRoot && webRoot) {
    if (emailRoot === webRoot) {
      domainConsistency = 'consistent';
      consistencySummary = `Recruiter email domain (${recruiterEmailDomain}) matches the referenced website domain (${websiteDomain}).`;
    } else {
      domainConsistency = 'domain_mismatch';
      consistencySummary = `Recruiter email domain (${recruiterEmailDomain}) does not match the stated website domain (${websiteDomain}).`;
    }
  } else if (emailRoot && emailDomainType === 'corporate') {
    const rootLabel = emailRoot.split('.')[0] ?? '';
    if (companySlug && companySlug.length >= 3) {
      if (rootLabel.includes(companySlug) || companySlug.includes(rootLabel)) {
        domainConsistency = 'consistent';
        consistencySummary = `Corporate email domain (${recruiterEmailDomain}) aligns textually with "${companyName}".`;
      } else {
        domainConsistency = 'domain_mismatch';
        consistencySummary = `Corporate email domain (${recruiterEmailDomain}) differs from the stated company name "${companyName}". Verify if it is a parent/recruiting domain.`;
      }
    } else {
      domainConsistency = 'insufficient_data';
      consistencySummary = `Corporate email domain (${recruiterEmailDomain}) found, but no company website URL was included to cross-check.`;
    }
  } else if (webRoot) {
    domainConsistency = 'insufficient_data';
    consistencySummary = `Website domain (${websiteDomain}) found, but no recruiter email address was present in the offer text.`;
  }

  // 4. Separate verifiable evidence vs unverified details
  const verifiableEvidence: string[] = [];
  const unverifiedDetails: string[] = [];

  if (recruiterEmailDomain) {
    if (emailDomainType === 'corporate') {
      verifiableEvidence.push(
        `Text analysis verified a non-webmail recruiter domain: @${recruiterEmailDomain}.`
      );
    } else if (emailDomainType === 'free_webmail') {
      verifiableEvidence.push(
        `Text analysis verified a free consumer webmail domain: @${recruiterEmailDomain}.`
      );
    } else if (emailDomainType === 'disposable') {
      verifiableEvidence.push(
        `Text analysis verified a disposable email domain: @${recruiterEmailDomain}.`
      );
    }
  } else {
    unverifiedDetails.push('No recruiter email address was found in the submitted offer.');
  }

  if (websiteDomain) {
    verifiableEvidence.push(`Website domain extracted from submission: ${websiteDomain}.`);
  } else {
    unverifiedDetails.push(
      'No official company website URL was included in the offer; look up the company independently.'
    );
  }

  if (shortenersFound.length > 0) {
    verifiableEvidence.push(
      `Shortened URL domain(s) detected (${shortenersFound.join(', ')}), which obscure the final destination.`
    );
  }

  if (externalSignals?.checked_domain) {
    if (externalSignals.dns_mx_verified === true) {
      verifiableEvidence.push(
        `Public DNS lookup confirmed active MX mail records for ${externalSignals.checked_domain}.`
      );
    } else if (externalSignals.dns_mx_verified === false) {
      verifiableEvidence.push(
        `Public DNS lookup found no MX mail records for ${externalSignals.checked_domain}.`
      );
    }
    if (externalSignals.website_reachable === true) {
      verifiableEvidence.push(
        `Public HTTPS check confirmed ${externalSignals.checked_domain} responded over TLS.`
      );
    } else if (externalSignals.website_reachable === false) {
      unverifiedDetails.push(
        `Live HTTPS reachability for ${externalSignals.checked_domain} could not be confirmed automatically.`
      );
    }
  } else if (websiteDomain || (recruiterEmailDomain && emailDomainType === 'corporate')) {
    unverifiedDetails.push(
      'Domain ownership age (WHOIS), SSL certificate holder, and DNS records were not queried offline.'
    );
  }

  if (companyName) {
    unverifiedDetails.push(
      `Legal business registration and incorporation status for "${companyName}" are not verified by text analysis.`
    );
    unverifiedDetails.push(
      `The sender's employment and authorization to hire on behalf of "${companyName}" must be verified via official channels.`
    );
  } else {
    unverifiedDetails.push('Company name could not be reliably extracted from the offer text.');
  }

  return {
    company_name: companyName,
    company_website: companyWebsite,
    website_domain: websiteDomain,
    recruiter_email_domain: recruiterEmailDomain,
    email_domain_type: emailDomainType,
    domain_consistency: domainConsistency,
    consistency_summary: consistencySummary,
    dns_mx_verified: externalSignals?.dns_mx_verified ?? null,
    website_reachable: externalSignals?.website_reachable ?? null,
    verifiable_evidence: verifiableEvidence,
    unverified_details: unverifiedDetails,
  };
}

function parseMonthlyStipend(text: string): {
  stipend_display: string;
  stipend_monthly_value: number | null;
  stipend_currency: string | null;
} {
  if (/\bunpaid\b/i.test(text)) {
    return { stipend_display: 'Unpaid', stipend_monthly_value: 0, stipend_currency: null };
  }

  const stipendMatch = text.match(
    /(?:rs\.?|inr|₹|\$|usd|eur|€|gbp|£)\s*([\d,]{3,8})(?:\s*(?:\/|\s*per\s*)\s*(month|mo|week|wk|day))?/i
  );
  if (!stipendMatch) {
    return {
      stipend_display: 'Not specified',
      stipend_monthly_value: null,
      stipend_currency: null,
    };
  }

  const raw = stipendMatch[0].replace(/\s+/g, ' ').trim();
  const numeric = Number(stipendMatch[1].replace(/,/g, ''));
  const period = (stipendMatch[2] ?? 'month').toLowerCase();
  const currency = /\$|usd/i.test(raw)
    ? 'USD'
    : /eur|€/i.test(raw)
    ? 'EUR'
    : /gbp|£/i.test(raw)
    ? 'GBP'
    : 'INR';

  let monthly = Number.isFinite(numeric) ? numeric : null;
  if (monthly !== null) {
    if (period.startsWith('week') || period === 'wk') monthly = Math.round(monthly * 4.3);
    if (period === 'day') monthly = Math.round(monthly * 22);
  }

  return {
    stipend_display: raw,
    stipend_monthly_value: monthly,
    stipend_currency: currency,
  };
}

function parseDuration(text: string): { duration: string; duration_weeks: number | null } {
  const match = text.match(/\b(\d{1,2})\s*(?:-|\s)?\s*(weeks?|months?)\b/i);
  if (!match) {
    return { duration: 'Not specified', duration_weeks: null };
  }
  const num = Number(match[1]);
  const unit = match[2].toLowerCase();
  const weeks = unit.startsWith('month') ? num * 4 : num;
  return {
    duration: `${num} ${unit.startsWith('month') ? (num === 1 ? 'month' : 'months') : num === 1 ? 'week' : 'weeks'}`,
    duration_weeks: Number.isFinite(weeks) ? weeks : null,
  };
}

function parseWorkModeAndWorkload(text: string): { work_mode: WorkMode; workload: string } {
  let workMode: WorkMode = 'Unspecified';
  if (/\b(?:remote|work from home|wfh)\b/i.test(text)) {
    workMode = 'Remote';
  } else if (/\bhybrid\b/i.test(text)) {
    workMode = 'Hybrid';
  } else if (/\b(?:on[- ]?site|in[- ]?office)\b/i.test(text)) {
    workMode = 'On-site';
  }

  const hoursMatch = text.match(/\b(\d{1,2}\s*(?:-|to)?\s*\d{0,2}\s*hours?\s*(?:daily|per day|a day|per week|weekly))\b/i);
  const scheduleType = /\bpart[- ]?time\b/i.test(text)
    ? 'Part-time'
    : /\bfull[- ]?time\b/i.test(text)
    ? 'Full-time'
    : null;

  const parts = [hoursMatch?.[1], scheduleType, workMode !== 'Unspecified' ? workMode : null].filter(
    Boolean
  );
  return {
    work_mode: workMode,
    workload: parts.length > 0 ? parts.join(' • ') : 'Not specified',
  };
}

function extractLearningOpportunities(
  text: string,
  positiveObservations: PositiveObservation[]
): string[] {
  const found = new Set<string>();
  const patterns: Array<[RegExp, string]> = [
    [/\b(?:senior|engineering|dedicated)\s+mentor(?:ship)?\b/i, 'Dedicated mentorship'],
    [/\bcode\s*reviews?\b/i, 'Structured code reviews'],
    [/\bbackend\s+apis?\b/i, 'Backend API development'],
    [/\bfrontend|react|ui\b/i, 'Frontend engineering'],
    [/\bautomated\s+tests?\b/i, 'Automated testing practices'],
    [/\bdata\s+(?:science|analytics|pipelines?)\b/i, 'Data & analytics projects'],
    [/\breal[- ]world\s+projects?\b/i, 'Production project exposure'],
    [/\btraining\s+sessions?\b/i, 'Guided training sessions'],
  ];

  for (const [regex, label] of patterns) {
    if (regex.test(text)) found.add(label);
  }

  for (const obs of positiveObservations) {
    if (obs.title && found.size < 4 && /mentor|interview|assessment|project/i.test(obs.title)) {
      found.add(obs.title);
    }
  }

  return Array.from(found).slice(0, 5);
}

export function extractOfferMetadata(
  redactedText: string,
  positiveObservations: PositiveObservation[],
  rawMeta?: RawGeminiOfferMetadata | null
): OfferMetadata {
  const parsedStipend = parseMonthlyStipend(redactedText);
  const parsedDuration = parseDuration(redactedText);
  const parsedWorkload = parseWorkModeAndWorkload(redactedText);
  const heuristicLearning = extractLearningOpportunities(redactedText, positiveObservations);

  const aiLearning = Array.isArray(rawMeta?.learning_opportunities)
    ? rawMeta.learning_opportunities
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 2)
        .map((item) => item.trim())
        .slice(0, 5)
    : [];

  const workModeRaw = (rawMeta?.work_mode ?? '').trim();
  const normalizedWorkMode: WorkMode =
    workModeRaw === 'Remote' || workModeRaw === 'Hybrid' || workModeRaw === 'On-site'
      ? workModeRaw
      : parsedWorkload.work_mode;

  return {
    stipend_display:
      rawMeta?.stipend_display?.trim() || parsedStipend.stipend_display,
    stipend_monthly_value: parsedStipend.stipend_monthly_value,
    stipend_currency: parsedStipend.stipend_currency,
    duration: rawMeta?.duration?.trim() || parsedDuration.duration,
    duration_weeks: parsedDuration.duration_weeks,
    workload: rawMeta?.workload?.trim() || parsedWorkload.workload,
    work_mode: normalizedWorkMode,
    learning_opportunities: aiLearning.length > 0 ? aiLearning : heuristicLearning,
  };
}

function splitIntoSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?\n])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function getIndicatorSeverity(id: IndicatorId, confidence: EvidenceConfidence): HighlightSeverity {
  if (id === 'upfront_fee' || id === 'otp_or_banking') return 'critical';
  if (id === 'implausible_stipend' || (id === 'no_assessment' && confidence === 'high')) {
    return 'high';
  }
  if (id === 'vague_role') return 'low';
  return 'medium';
}

function getIndicatorEpistemicSource(
  id: IndicatorId,
  companyIntel: CompanyIntelligence
): EpistemicSource {
  if (
    id === 'personal_email' &&
    (companyIntel.email_domain_type === 'free_webmail' ||
      companyIntel.email_domain_type === 'disposable')
  ) {
    return 'verified_fact';
  }
  return 'ai_observation';
}

export function buildExplainableHighlights(
  redactedText: string,
  validatedFlags: ValidatedFlag[],
  companyIntel: CompanyIntelligence
): ExplainableHighlight[] {
  const sentences = splitIntoSentences(redactedText);
  const highlights: ExplainableHighlight[] = [];
  const usedSentences = new Set<string>();

  for (const flag of validatedFlags) {
    const canonicalExcerpt = canonicalizeForMatch(flag.evidence_excerpt);
    const matchingSentence =
      sentences.find((sentence) => {
        const canonicalSentence = canonicalizeForMatch(sentence);
        return canonicalSentence.includes(canonicalExcerpt);
      }) ?? flag.evidence_excerpt;

    const cleanSentence = matchingSentence.trim();
    const dedupeKey = `${flag.indicator_id}:${cleanSentence.toLowerCase()}`;
    if (usedSentences.has(dedupeKey)) continue;
    usedSentences.add(dedupeKey);

    const def = INDICATOR_ALLOWLIST[flag.indicator_id];
    highlights.push({
      id: `hl-${flag.indicator_id}-${highlights.length + 1}`,
      sentence: cleanSentence,
      indicator_id: flag.indicator_id,
      indicator_name: flag.name,
      severity: getIndicatorSeverity(flag.indicator_id, flag.confidence),
      why_flagged: flag.explanation,
      verification_steps: [flag.recommended_action, ...def.verificationSteps].filter(
        (step, idx, arr) => arr.indexOf(step) === idx
      ),
      epistemic_source: getIndicatorEpistemicSource(flag.indicator_id, companyIntel),
    });
  }

  return highlights;
}

export function createInconclusiveAssessment(
  redactedText: string,
  sourceType: SourceType,
  reason?: string
): FinalAssessment {
  const companyIntelligence = extractCompanyIntelligence(redactedText, null);
  const offerMetadata = extractOfferMetadata(redactedText, []);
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
    company_intelligence: companyIntelligence,
    offer_metadata: offerMetadata,
    explainable_highlights: [],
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
 * - Enriches with Company Verification Intelligence, Offer Metadata, and Explainable Highlights.
 */
export function scoreAndValidateAnalysis(
  rawAnalysis: RawGeminiAnalysis,
  redactedText: string,
  sourceType: SourceType,
  externalSignals?: ExternalVerificationSignals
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

  const companyName = rawAnalysis.company_name ? rawAnalysis.company_name.trim() : null;
  const companyIntelligence = extractCompanyIntelligence(
    redactedText,
    companyName,
    rawAnalysis.company_website,
    rawAnalysis.recruiter_email_domain,
    externalSignals
  );
  const offerMetadata = extractOfferMetadata(
    redactedText,
    positiveObservations,
    rawAnalysis.offer_metadata
  );
  const explainableHighlights = buildExplainableHighlights(
    redactedText,
    validatedFlags,
    companyIntelligence
  );

  const summary =
    (rawAnalysis.summary ?? '').trim() ||
    `Detected ${validatedFlags.length} evidence-backed warning indicator${validatedFlags.length === 1 ? '' : 's'} with a deterministic score of ${riskScore}/100 (${riskLevel}).`;

  return {
    assessment_status: 'completed',
    risk_score: riskScore,
    risk_level: riskLevel,
    summary,
    company_name: companyName,
    role_title: rawAnalysis.role_title ? rawAnalysis.role_title.trim() : null,
    flags: validatedFlags,
    evidence: validatedFlags.map((f) => f.evidence_excerpt),
    positive_observations: positiveObservations,
    recommendations: Array.from(recommendationSet),
    critical_warnings: criticalWarnings,
    company_intelligence: companyIntelligence,
    offer_metadata: offerMetadata,
    explainable_highlights: explainableHighlights,
    redacted_text: redactedText,
    source_type: sourceType,
    disclaimer: MANDATORY_DISCLAIMER,
  };
}
