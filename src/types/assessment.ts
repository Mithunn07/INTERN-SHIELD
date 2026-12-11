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

export type ApplicationStage =
  | 'Saved'
  | 'Applied'
  | 'Interview'
  | 'Selected'
  | 'Rejected';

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
  description: string;
}

export const INDICATOR_ALLOWLIST: Record<IndicatorId, IndicatorDefinition> = {
  upfront_fee: {
    id: 'upfront_fee',
    name: 'Upfront fee request',
    points: 25,
    critical: true,
    description:
      'Requests for registration, training, security deposit, laptop/kit, or certificate fees paid by the candidate.',
  },
  otp_or_banking: {
    id: 'otp_or_banking',
    name: 'OTP or banking credential request',
    points: 25,
    critical: true,
    description:
      'Requests for OTPs, UPI PINs, net-banking logins, CVV numbers, or sensitive financial verification codes.',
  },
  implausible_stipend: {
    id: 'implausible_stipend',
    name: 'Implausible stipend',
    points: 15,
    critical: false,
    description:
      'Unrealistically high stipend or compensation compared to typical internship norms.',
  },
  no_assessment: {
    id: 'no_assessment',
    name: 'No assessment',
    points: 10,
    critical: false,
    description:
      'Direct selection or guaranteed offer without an interview, coding test, or screening.',
  },
  urgency_pressure: {
    id: 'urgency_pressure',
    name: 'Urgency or pressure',
    points: 10,
    critical: false,
    description:
      'Artificial deadlines or countdowns pressuring candidates to respond or pay immediately.',
  },
  personal_email: {
    id: 'personal_email',
    name: 'Personal email',
    points: 10,
    critical: false,
    description:
      'Recruiter uses free personal webmail rather than an official corporate domain.',
  },
  vague_role: {
    id: 'vague_role',
    name: 'Vague role',
    points: 5,
    critical: false,
    description:
      'Generic or unclear job responsibilities lacking concrete deliverables or mentorship details.',
  },
};

export interface DetectedIndicator {
  indicator_id: IndicatorId;
  name: string;
  points: number;
  detected: boolean;
  evidence_excerpt: string;
  explanation: string;
  recommended_action: string;
  confidence: EvidenceConfidence;
  critical?: boolean;
}

export interface PositiveObservation {
  title: string;
  evidence_excerpt?: string;
  detail: string;
}

export interface CriticalWarning {
  indicator_id: IndicatorId;
  title: string;
  message: string;
  evidence_excerpt: string;
}

export interface AnalysisResult {
  assessment_status: AssessmentStatus;
  risk_score: number;
  risk_level: RiskLevel;
  summary: string;
  company_name?: string | null;
  role_title?: string | null;
  flags: DetectedIndicator[];
  evidence: string[];
  positive_observations: PositiveObservation[];
  recommendations: string[];
  critical_warnings: CriticalWarning[];
  company_intelligence?: CompanyIntelligence;
  offer_metadata?: OfferMetadata;
  explainable_highlights?: ExplainableHighlight[];
  redacted_text: string;
  source_type: SourceType;
  disclaimer: string;
  analysis_mode?: 'gemini-live' | 'local-demo';
  created_at?: string;
  saved_offer_id?: string;
  saved_analysis_id?: string;
  application_stage?: ApplicationStage;
  application_date?: string | null;
  application_notes?: string;
}

export interface SavedAssessmentRecord {
  id: string;
  offer_id: string;
  user_id: string;
  source_type: SourceType;
  company_name: string | null;
  role_title: string | null;
  company_website?: string | null;
  recruiter_email_domain?: string | null;
  application_stage: ApplicationStage;
  application_date: string | null;
  application_notes: string;
  updated_at?: string;
  redacted_text: string;
  assessment_status: AssessmentStatus;
  risk_score: number;
  risk_level: RiskLevel;
  summary: string;
  flags: DetectedIndicator[];
  positive_observations: PositiveObservation[];
  critical_warnings: CriticalWarning[];
  recommendations: string[];
  company_intelligence?: CompanyIntelligence;
  offer_metadata?: OfferMetadata;
  explainable_highlights?: ExplainableHighlight[];
  created_at: string;
}
