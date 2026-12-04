import { describe, expect, it } from 'vitest';
import { validateEmailAddress } from '@/utils/emailValidation';

describe('validateEmailAddress', () => {
  it('accepts valid standard and academic email addresses', () => {
    expect(validateEmailAddress('student@university.edu')).toEqual({
      valid: true,
      error: null,
      suggestion: null,
      normalized: 'student@university.edu',
    });

    expect(validateEmailAddress('  first.last+intern@company.co.in  ')).toEqual({
      valid: true,
      error: null,
      suggestion: null,
      normalized: 'first.last+intern@company.co.in',
    });
  });

  it('rejects empty, whitespace, missing-@, and missing-TLD addresses', () => {
    expect(validateEmailAddress('').valid).toBe(false);
    expect(validateEmailAddress('   ').valid).toBe(false);
    expect(validateEmailAddress('notanemail').valid).toBe(false);
    expect(validateEmailAddress('user@localhost').valid).toBe(false);
    expect(validateEmailAddress('user name@gmail.com').valid).toBe(false);
    expect(validateEmailAddress('user@.gmail.com').valid).toBe(false);
    expect(validateEmailAddress('user@domain.c').valid).toBe(false);
    expect(validateEmailAddress('user..name@gmail.com').valid).toBe(false);
    expect(validateEmailAddress('a@b@gmail.com').valid).toBe(false);
  });

  it('provides a warning suggestion for common domain typos', () => {
    const result = validateEmailAddress('dudemithun07@gmai.com');
    expect(result.valid).toBe(true);
    expect(result.error).toBeNull();
    expect(result.suggestion).toBe('dudemithun07@gmail.com');

    const outlookTypo = validateEmailAddress('alex@outlok.com');
    expect(outlookTypo.suggestion).toBe('alex@outlook.com');
  });
});
