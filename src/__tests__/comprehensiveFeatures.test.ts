import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildExplainableHighlights,
  extractCompanyIntelligence,
  extractOfferMetadata,
  normalizeOfferText,
  redactSensitiveInfo,
  scoreAndValidateAnalysis,
  type RawGeminiAnalysis,
} from '../../supabase/functions/analyze-offer/engine';
import { DEMO_SAMPLE_OFFERS, runLocalDemoAnalysis } from '@/services/demoAnalyzer';
import {
  buildAssessmentPdfDocument,
  getAssessmentPdfFilename,
} from '@/utils/pdfReportGenerator';

describe('InternShield Comprehensive Platform Features', () => {
  it('1. Company Verification Intelligence detects consistent corporate domain & separates verifiable evidence from unverified details', () => {
    const offerText = redactSensitiveInfo(
      normalizeOfferText(
        'Dear Candidate, Northstar Systems (https://northstarsystems.com) offers you a 12-week Software Engineering Internship. ' +
          'Reply to careers@northstarsystems.com within 7 business days.'
      )
    );

    const intel = extractCompanyIntelligence(
      offerText,
      'Northstar Systems',
      null,
      null,
      {
        checked_domain: 'northstarsystems.com',
        dns_mx_verified: true,
        website_reachable: true,
      }
    );

    expect(intel.company_name).toBe('Northstar Systems');
    expect(intel.website_domain).toBe('northstarsystems.com');
    expect(intel.recruiter_email_domain).toBe('northstarsystems.com');
    expect(intel.email_domain_type).toBe('corporate');
    expect(intel.domain_consistency).toBe('consistent');
    expect(intel.verifiable_evidence.some((e) => e.includes('MX mail records'))).toBe(true);
    expect(intel.unverified_details.some((d) => d.includes('Legal business registration'))).toBe(
      true
    );
  });

  it('2. Company Verification Intelligence flags personal webmail and explicit domain mismatches', () => {
    const webmailText = redactSensitiveInfo(
      'Contact hr.apexglobal@gmail.com to confirm your internship at ApexGlobal Solutions.'
    );
    const webmailIntel = extractCompanyIntelligence(webmailText, 'ApexGlobal Solutions');
    expect(webmailIntel.email_domain_type).toBe('free_webmail');
    expect(webmailIntel.domain_consistency).toBe('personal_webmail');

    const mismatchText = redactSensitiveInfo(
      'Visit https://acmerobotics.com and reply to hr@acme-verify-portal.info to confirm.'
    );
    const mismatchIntel = extractCompanyIntelligence(mismatchText, 'Acme Robotics');
    expect(mismatchIntel.domain_consistency).toBe('domain_mismatch');
  });

  it('3. Offer Metadata extractor parses stipend, duration, workload, and learning opportunities for comparison', () => {
    const standardSample = DEMO_SAMPLE_OFFERS.find((s) => s.id === 'low-risk')!;
    const result = runLocalDemoAnalysis(standardSample.text, 'text');

    expect(result.offer_metadata).toBeDefined();
    expect(result.offer_metadata!.stipend_display).toMatch(/28,000/);
    expect(result.offer_metadata!.stipend_monthly_value).toBe(28000);
    expect(result.offer_metadata!.stipend_currency).toBe('INR');
    expect(result.offer_metadata!.duration).toBe('12 weeks');
    expect(result.offer_metadata!.duration_weeks).toBe(12);
    expect(result.offer_metadata!.learning_opportunities.length).toBeGreaterThan(0);

    const parsedMeta = extractOfferMetadata(
      'Join our Hybrid 6 months Data Science Internship paying $2,000/month with code reviews.',
      []
    );
    expect(parsedMeta.work_mode).toBe('Hybrid');
    expect(parsedMeta.duration_weeks).toBe(24);
    expect(parsedMeta.stipend_currency).toBe('USD');
  });

  it('4. Explainable AI highlights map suspicious sentences, severity, verification steps, and epistemic distinction', () => {
    const offerText = redactSensitiveInfo(
      normalizeOfferText(
        'Congratulations! You have been directly selected with no interview at ApexGlobal Solutions. ' +
          'Reply within 2 hours to hr.apexglobal@gmail.com and pay INR 1,499 registration fee today.'
      )
    );

    const raw: RawGeminiAnalysis = {
      company_name: 'ApexGlobal Solutions',
      sufficient_information: true,
      flags: [
        {
          indicator_id: 'upfront_fee',
          detected: true,
          evidence_excerpt: 'pay INR 1,499 registration fee',
          explanation: 'Registration fee requested upfront.',
          recommended_action: 'Do not pay registration fees.',
          confidence: 'high',
        },
        {
          indicator_id: 'personal_email',
          detected: true,
          evidence_excerpt: '[redacted-email]@gmail.com',
          explanation: 'Uses free personal webmail.',
          recommended_action: 'Confirm corporate email.',
          confidence: 'high',
        },
      ],
    };

    const result = scoreAndValidateAnalysis(raw, offerText, 'text');
    const highlights = buildExplainableHighlights(
      offerText,
      result.flags,
      result.company_intelligence
    );

    expect(highlights).toHaveLength(2);
    const feeHighlight = highlights.find((h) => h.indicator_id === 'upfront_fee')!;
    const emailHighlight = highlights.find((h) => h.indicator_id === 'personal_email')!;

    expect(feeHighlight.severity).toBe('critical');
    expect(feeHighlight.epistemic_source).toBe('ai_observation');
    expect(feeHighlight.verification_steps.length).toBeGreaterThan(1);

    expect(emailHighlight.epistemic_source).toBe('verified_fact');
  });

  it('5. PDF Assessment Report generator produces a valid downloadable PDF document', () => {
    const highRiskSample = DEMO_SAMPLE_OFFERS.find((s) => s.id === 'high-risk')!;
    const analysis = runLocalDemoAnalysis(highRiskSample.text, 'text');

    const doc = buildAssessmentPdfDocument(analysis);
    const pdfBytes = doc.output('arraybuffer');
    expect(pdfBytes.byteLength).toBeGreaterThan(1000);
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(1);

    const filename = getAssessmentPdfFilename(analysis);
    expect(filename).toMatch(/^InternShield-Report-.*\.pdf$/);
  });

  it('6. Platform SQL migration enforces Application Tracker constraints and owner-only RLS policies', () => {
    const migrationPath = resolve(
      process.cwd(),
      'supabase/migrations/20261211000001_comprehensive_platform.sql'
    );
    const sql = readFileSync(migrationPath, 'utf-8');

    expect(sql).toMatch(/application_stage.*'Saved', 'Applied', 'Interview', 'Selected', 'Rejected'/s);
    expect(sql).toMatch(/CREATE POLICY "offers_update_own"/i);
    expect(sql).toMatch(/ALTER TABLE public\.scam_quiz_attempts ENABLE ROW LEVEL SECURITY/i);
    expect(sql).toMatch(/auth\.uid\(\) = user_id/i);
  });
});
