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
  description: string;
}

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
  redacted_text: string;
  source_type: SourceType;
  disclaimer: string;
  analysis_mode?: 'gemini-live' | 'local-demo';
  created_at?: string;
  saved_offer_id?: string;
  saved_analysis_id?: string;
}

export interface SavedAssessmentRecord {
  id: string;
  offer_id: string;
  user_id: string;
  source_type: SourceType;
  company_name: string | null;
  role_title: string | null;
  redacted_text: string;
  assessment_status: AssessmentStatus;
  risk_score: number;
  risk_level: RiskLevel;
  summary: string;
  flags: DetectedIndicator[];
  positive_observations: PositiveObservation[];
  critical_warnings: CriticalWarning[];
  recommendations: string[];
  created_at: string;
}

