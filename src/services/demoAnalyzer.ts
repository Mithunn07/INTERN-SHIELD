import {
  INDICATOR_ALLOWLIST,
  isInsufficientInput,
  normalizeOfferText,
  redactSensitiveInfo,
  scoreAndValidateAnalysis,
  type RawGeminiAnalysis,
  type RawGeminiFlag,
  type RawGeminiObservation,
} from '../../supabase/functions/analyze-offer/engine';
import type { AnalysisResult, SourceType } from '@/types/assessment';

export interface DemoSampleOffer {
  id: string;
  label: string;
  text: string;
}

export const DEMO_SAMPLE_OFFERS: DemoSampleOffer[] = [
  {
    id: 'high-risk',
    label: 'High-Risk Scam Sample',
    text: `Congratulations! You have been directly selected with no interview for a Remote Software & Data Internship at ApexGlobal Solutions.
Compensation: Rs 85,000/month for flexible work from home easy tasks (1 hour daily).
To confirm your seat, reply within 2 hours to hr.apexglobal@gmail.com with the 6-digit OTP sent to your phone and pay a refundable INR 1,499 registration and training fee today.`,
  },
  {
    id: 'elevated-risk',
    label: 'Elevated-Risk Sample',
    text: `Hello Candidate,
You are invited to join Horizon Digital Ventures as a Marketing Operations Intern. No technical assessment is required—your profile was shortlisted directly.
Please send your confirmation within 4 hours to recruiting.horizon@gmail.com to lock your onboarding batch.`,
  },
  {
    id: 'low-risk',
    label: 'Standard Offer Sample',
    text: `Dear Candidate,
Following your two technical interviews and coding assessment with the Platform Engineering team at Northstar Systems, we are pleased to offer you a 12-week Summer Software Engineering Internship.
Monthly Stipend: INR 28,000/month. You will report to a senior engineering mentor and work on backend APIs and automated tests.
Please reply to careers@northstarsystems.com within 7 business days with any questions.`,
  },
];

function extractSnippet(text: string, regex: RegExp): string | null {
  const match = text.match(regex);
  if (!match || !match[0]) return null;
  return match[0].replace(/\s+/g, ' ').trim().slice(0, 180);
}

function detectImplausibleStipend(text: string): string | null {
  const dailyOrWeekly = extractSnippet(
    text,
    /\bearn\s+(?:rs\.?|inr|₹|\$|usd)?\s*[\d,]+\s*(?:daily|per\s*day|weekly|per\s*week|from\s*day\s*one)[^.\n]{0,40}/i
  );
  if (dailyOrWeekly) return dailyOrWeekly;

  const amountRegex = /(?:rs\.?|inr|₹|\$|usd)\s*([\d,]{4,})(?:\s*(?:\/|\s*per\s*)\s*(?:month|mo|week|day))?/gi;
  let m: RegExpExecArray | null;
  while ((m = amountRegex.exec(text)) !== null) {
    const rawMatch = m[0];
    const numeric = Number(m[1].replace(/,/g, ''));
    const isUsd = /\$|usd/i.test(rawMatch);
    const isPerDayOrWeek = /week|day/i.test(rawMatch);

    if ((isUsd && numeric >= 5000) || (!isUsd && numeric >= 55000) || (isPerDayOrWeek && numeric >= 5000)) {
      return rawMatch.trim();
    }
  }

  return null;
}

function inferCompanyAndRole(text: string): { companyName: string | null; roleTitle: string | null } {
  const companyMatch = text.match(/\bat\s+([A-Z][A-Za-z0-9&.\- ]{2,40})(?:[.,\n]|$)/);
  const roleMatch = text.match(
    /\b((?:Summer\s+|Remote\s+)?[A-Z][A-Za-z &/\-]{2,35}?\s+Intern(?:ship)?)\b/
  );
  return {
    companyName: companyMatch?.[1]?.trim() || null,
    roleTitle: roleMatch?.[1]?.trim() || null,
  };
}

/**
 * Deterministic local heuristic analyzer used when no Gemini API key or deployed
 * Supabase Edge Function is configured yet. Uses the same backend scoring &
 * verbatim evidence validation engine.
 */
export function runLocalDemoAnalysis(
  reviewedText: string,
  sourceType: SourceType
): AnalysisResult {
  const normalized = normalizeOfferText(reviewedText);
  const redactedText = redactSensitiveInfo(normalized);

  if (isInsufficientInput(redactedText)) {
    const inconclusive = scoreAndValidateAnalysis(
      { sufficient_information: false },
      redactedText,
      sourceType
    );
    return { ...inconclusive, analysis_mode: 'local-demo' };
  }

  const candidateFlags: RawGeminiFlag[] = [];

  const upfrontExcerpt = extractSnippet(
    redactedText,
    /\b(?:pay|deposit|transfer|send|remit)[^.\n]{0,75}\b(?:registration|training|onboarding|security|kit|laptop|certificate|processing|portal|activation)\s*(?:and\s+\w+\s+)?(?:fee|deposit|charge|charges)?|\b(?:registration|training|onboarding|processing|security)\s+(?:fee|deposit|charges?)\b[^.\n]{0,40}/i
  );
  if (upfrontExcerpt) {
    candidateFlags.push({
      indicator_id: 'upfront_fee',
      detected: true,
      evidence_excerpt: upfrontExcerpt,
      explanation:
        'The message references a registration, training, deposit, or onboarding fee requested from the candidate.',
      recommended_action: INDICATOR_ALLOWLIST.upfront_fee.defaultRecommendation,
      confidence: 'high',
    });
  }

  const otpExcerpt = extractSnippet(
    redactedText,
    /[^.\n]{0,35}\b(?:otp|one[- ]time password|upi\s*pin|cvv|net[- ]?banking|bank(?:ing)?\s*(?:login|password|credentials|pin)|debit\s*card\s*pin|atm\s*pin)\b[^.\n]{0,45}/i
  );
  if (otpExcerpt) {
    candidateFlags.push({
      indicator_id: 'otp_or_banking',
      detected: true,
      evidence_excerpt: otpExcerpt,
      explanation:
        'The message asks for an OTP, PIN, or banking credential that recruiters should never request.',
      recommended_action: INDICATOR_ALLOWLIST.otp_or_banking.defaultRecommendation,
      confidence: 'high',
    });
  }

  const stipendExcerpt = detectImplausibleStipend(redactedText);
  if (stipendExcerpt) {
    candidateFlags.push({
      indicator_id: 'implausible_stipend',
      detected: true,
      evidence_excerpt: stipendExcerpt,
      explanation:
        'The promised compensation appears unusually high relative to typical student internship benchmarks.',
      recommended_action: INDICATOR_ALLOWLIST.implausible_stipend.defaultRecommendation,
      confidence: 'medium',
    });
  }

  const noAssessmentExcerpt = extractSnippet(
    redactedText,
    /\b(?:no\s+(?:technical\s+)?(?:interview|assessment|test)|without\s+(?:any\s+)?interview|direct(?:ly)?\s+select(?:ed|ion)|instant\s+offer|guaranteed\s+selection)\b[^.\n]{0,45}/i
  );
  if (noAssessmentExcerpt) {
    candidateFlags.push({
      indicator_id: 'no_assessment',
      detected: true,
      evidence_excerpt: noAssessmentExcerpt,
      explanation:
        'The offer bypasses interviews, portfolio reviews, or technical assessments.',
      recommended_action: INDICATOR_ALLOWLIST.no_assessment.defaultRecommendation,
      confidence: 'high',
    });
  }

  const urgencyExcerpt = extractSnippet(
    redactedText,
    /\b(?:within\s+\d+\s+(?:hour|hr|minute|min)s?|pay\s+(?:today|immediately|now|urgently)|offer\s+expires\s+(?:today|tonight|in\s+\d+)|limited\s+slots?\s+left|act\s+fast|reply\s+immediately)\b[^.\n]{0,45}/i
  );
  if (urgencyExcerpt) {
    candidateFlags.push({
      indicator_id: 'urgency_pressure',
      detected: true,
      evidence_excerpt: urgencyExcerpt,
      explanation:
        'Short response or payment countdowns can pressure students into acting before verifying the offer.',
      recommended_action: INDICATOR_ALLOWLIST.urgency_pressure.defaultRecommendation,
      confidence: 'high',
    });
  }

  const personalEmailExcerpt = extractSnippet(
    redactedText,
    /(?:\[redacted-email\]|[a-z0-9._%+-]+)@(?:gmail\.com|yahoo\.com|yahoo\.co\.in|outlook\.com|hotmail\.com|proton\.me|protonmail\.com|rediffmail\.com)\b/i
  );
  if (personalEmailExcerpt) {
    candidateFlags.push({
      indicator_id: 'personal_email',
      detected: true,
      evidence_excerpt: personalEmailExcerpt,
      explanation:
        'Outreach uses a free consumer webmail domain instead of an official corporate email domain.',
      recommended_action: INDICATOR_ALLOWLIST.personal_email.defaultRecommendation,
      confidence: 'high',
    });
  }

  const vagueRoleExcerpt = extractSnippet(
    redactedText,
    /\b(?:work\s+from\s+home\s+easy\s+tasks?|simple\s+copy[- ]paste|easy\s+online\s+tasks?|no\s+experience\s+needed|no\s+skills?\s+required|part[- ]time\s+typing\s+job)\b[^.\n]{0,40}/i
  );
  if (vagueRoleExcerpt) {
    candidateFlags.push({
      indicator_id: 'vague_role',
      detected: true,
      evidence_excerpt: vagueRoleExcerpt,
      explanation:
        'The role description relies on generic promises rather than concrete deliverables or engineering/business duties.',
      recommended_action: INDICATOR_ALLOWLIST.vague_role.defaultRecommendation,
      confidence: 'medium',
    });
  }

  const positiveObservations: RawGeminiObservation[] = [];
  const interviewMention = extractSnippet(
    redactedText,
    /\b(?:technical\s+interviews?|coding\s+assessment|report\s+to\s+a\s+senior\s+\w+\s+mentor)\b[^.\n]{0,40}/i
  );
  if (interviewMention && !noAssessmentExcerpt) {
    positiveObservations.push({
      title: 'Structured selection or mentorship details mentioned',
      evidence_excerpt: interviewMention,
      detail:
        'The text mentions prior interviews, assessments, or mentorship structure. Still verify independently.',
    });
  }

  const corporateEmailMatch = redactedText.match(
    /\[redacted-email\]@(?!(?:gmail|yahoo|outlook|hotmail|proton|protonmail|rediffmail)\.)([a-z0-9.-]+\.[a-z]{2,})/i
  );
  if (corporateEmailMatch) {
    positiveObservations.push({
      title: 'Non-webmail domain referenced',
      evidence_excerpt: corporateEmailMatch[0],
      detail:
        'Check independently that this domain matches the organization’s official website and WHOIS/DNS ownership.',
    });
  }

  const { companyName, roleTitle } = inferCompanyAndRole(redactedText);

  const rawAnalysis: RawGeminiAnalysis = {
    company_name: companyName,
    role_title: roleTitle,
    sufficient_information: true,
    flags: candidateFlags,
    positive_observations: positiveObservations,
  };

  const validated = scoreAndValidateAnalysis(rawAnalysis, redactedText, sourceType);
  return {
    ...validated,
    analysis_mode: 'local-demo',
  };
}

