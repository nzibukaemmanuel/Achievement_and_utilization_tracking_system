/** Returns a validator that rejects an email already present in `existingEmails`. */
export function createDuplicateEmailValidator(
  existingEmails: string[],
): (email: string) => string | null {
  const emailSet = new Set(existingEmails.map((e) => e.toLowerCase()));
  return (email: string) =>
    emailSet.has(email.toLowerCase()) ? 'Company email address already exists.' : null;
}
