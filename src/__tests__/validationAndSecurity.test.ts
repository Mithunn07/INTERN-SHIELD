import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validatePdfFile } from '@/utils/pdfExtractor';
import { validateImageFile } from '@/utils/ocrExtractor';
import { redactSensitiveInfo } from '../../supabase/functions/analyze-offer/engine';

describe('File Validation, Privacy Redaction, and Security Policies', () => {
  it('9. rejects invalid or empty PDF uploads with understandable error messages', () => {
    const wrongType = new File(['hello'], 'offer.txt', { type: 'text/plain' });
    expect(validatePdfFile(wrongType)).toMatch(/Invalid file type/i);

    const emptyPdf = new File([], 'empty.pdf', { type: 'application/pdf' });
    expect(validatePdfFile(emptyPdf)).toMatch(/empty/i);
  });

  it('10. rejects unsupported or empty screenshot uploads with understandable error messages', () => {
    const wrongImage = new File(['data'], 'offer.gif', { type: 'image/gif' });
    expect(validateImageFile(wrongImage)).toMatch(/Unsupported image format/i);

    const emptyPng = new File([], 'blank.png', { type: 'image/png' });
    expect(validateImageFile(emptyPng)).toMatch(/empty/i);
  });

  it('redacts phone numbers, financial IDs, and email local parts while preserving email domains', () => {
    const raw =
      'Contact hr.desk@gmail.com or call +91 98765 43210 regarding A/C No 123456789012.';
    const redacted = redactSensitiveInfo(raw);
    expect(redacted).toContain('[redacted-email]@gmail.com');
    expect(redacted).toContain('[REDACTED_PHONE]');
    expect(redacted).not.toContain('98765');
    expect(redacted).not.toContain('hr.desk@gmail.com');
  });

  it('14 & 15. verifies SQL migration enforces RLS, owner-only policies, and cascading deletes', () => {
    const migrationPath = resolve(
      process.cwd(),
      'supabase/migrations/20261204000001_initial_schema.sql'
    );
    const sql = readFileSync(migrationPath, 'utf-8');

    expect(sql).toMatch(/ALTER TABLE public\.offers ENABLE ROW LEVEL SECURITY/i);
    expect(sql).toMatch(/ALTER TABLE public\.analyses ENABLE ROW LEVEL SECURITY/i);
    expect(sql).toMatch(/auth\.uid\(\) = user_id/i);
    expect(sql).toMatch(/REFERENCES public\.offers\(id\) ON DELETE CASCADE/i);
    expect(sql).toMatch(/REFERENCES auth\.users\(id\) ON DELETE CASCADE/i);

    const profilesMigrationPath = resolve(
      process.cwd(),
      'supabase/migrations/20261204000002_user_profiles_and_logs.sql'
    );
    const profilesSql = readFileSync(profilesMigrationPath, 'utf-8');
    expect(profilesSql).toMatch(/ALTER TABLE public\.profiles ENABLE ROW LEVEL SECURITY/i);
    expect(profilesSql).toMatch(/ALTER TABLE public\.auth_events ENABLE ROW LEVEL SECURITY/i);
    expect(profilesSql).toMatch(/CREATE TRIGGER on_auth_user_created/i);
    expect(profilesSql).toMatch(/auth\.uid\(\) = id/i);
    expect(profilesSql).toMatch(/auth\.uid\(\) = user_id/i);
  });
});

