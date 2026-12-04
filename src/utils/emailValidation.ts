export interface EmailValidationResult {
  valid: boolean;
  error: string | null;
  suggestion: string | null;
  normalized: string;
}

const COMMON_DOMAIN_TYPOS: Record<string, string> = {
  'gmai.com': 'gmail.com',
  'gmial.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gmaill.com': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.cm': 'gmail.com',
  'gmail.om': 'gmail.com',
  'gamil.con': 'gmail.com',
  'yaho.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'yahoo.co': 'yahoo.com',
  'outlok.com': 'outlook.com',
  'outloo.com': 'outlook.com',
  'outlook.con': 'outlook.com',
  'hotmai.com': 'hotmail.com',
  'hotmal.com': 'hotmail.com',
  'hotmial.com': 'hotmail.com',
  'hotmail.con': 'hotmail.com',
  'iclod.com': 'icloud.com',
  'icloud.con': 'icloud.com',
  'protonmai.com': 'protonmail.com',
  'protonmail.con': 'protonmail.com',
};

const EMAIL_LOCAL_REGEX = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
const DOMAIN_LABEL_REGEX = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/;
const TLD_REGEX = /^[A-Za-z]{2,63}$/;

/**
 * Validates an email address beyond permissive native `<input type="email">` checks
 * and detects common email-provider domain typos.
 */
export function validateEmailAddress(rawEmail: string): EmailValidationResult {
  const normalized = rawEmail.trim();

  if (!normalized) {
    return {
      valid: false,
      error: 'Please enter your email address.',
      suggestion: null,
      normalized,
    };
  }

  if (/\s/.test(normalized)) {
    return {
      valid: false,
      error: 'Email addresses cannot contain spaces. Use the format you@university.edu.',
      suggestion: null,
      normalized,
    };
  }

  if (normalized.length > 254) {
    return {
      valid: false,
      error: 'Email address is too long (maximum 254 characters).',
      suggestion: null,
      normalized,
    };
  }

  const atParts = normalized.split('@');
  if (atParts.length !== 2) {
    return {
      valid: false,
      error: 'Enter an email address with a single "@" symbol (for example, you@university.edu).',
      suggestion: null,
      normalized,
    };
  }

  const [localPart, domainPart] = atParts;

  if (
    !localPart ||
    localPart.length > 64 ||
    localPart.startsWith('.') ||
    localPart.endsWith('.') ||
    localPart.includes('..') ||
    !EMAIL_LOCAL_REGEX.test(localPart)
  ) {
    return {
      valid: false,
      error: 'The username before "@" is not valid. Enter an email like you@university.edu.',
      suggestion: null,
      normalized,
    };
  }

  if (!domainPart || !domainPart.includes('.')) {
    return {
      valid: false,
      error: 'Include a full domain after "@" (for example, gmail.com or university.edu).',
      suggestion: null,
      normalized,
    };
  }

  const labels = domainPart.split('.');
  const allLabelsValid = labels.every((label) => DOMAIN_LABEL_REGEX.test(label));
  const tld = labels[labels.length - 1];

  if (!allLabelsValid || !TLD_REGEX.test(tld)) {
    return {
      valid: false,
      error: 'That email domain does not look valid. Check for typos after "@" (e.g., .com or .edu).',
      suggestion: null,
      normalized,
    };
  }

  const correctedDomain = COMMON_DOMAIN_TYPOS[domainPart.toLowerCase()];
  const suggestion = correctedDomain ? `${localPart}@${correctedDomain}` : null;

  return {
    valid: true,
    error: null,
    suggestion,
    normalized,
  };
}
