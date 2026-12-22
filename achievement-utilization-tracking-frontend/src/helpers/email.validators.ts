/** Returns a validator that rejects an email already present in `existingEmails`. */
export function createDuplicateEmailValidator(
  existingEmails: string[],
): (email: string) => string | null {
  const emailSet = new Set(existingEmails.map((e) => e.toLowerCase()));
  return (email: string) =>
    emailSet.has(email.toLowerCase()) ? 'Company email address already exists.' : null;
}

const EMAIL_FORMAT_REGEX = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

/** Returns an error message if the email is missing or not a valid email shape, or null if valid. */
export function validateEmailFormat(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Email is required.';
  if (!EMAIL_FORMAT_REGEX.test(trimmed)) return 'Enter a valid email address.';
  return null;
}

const STAKEHOLDER_EMAIL_FORMAT_REGEX = /^[^\s@]+@amalitech\.com$/i;

export function validateStakeholderEmailFormat(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Email is required.';
  if (!STAKEHOLDER_EMAIL_FORMAT_REGEX.test(trimmed)) {
    return 'Email must be a valid @amalitech.com address';
  }
  return null;
}
