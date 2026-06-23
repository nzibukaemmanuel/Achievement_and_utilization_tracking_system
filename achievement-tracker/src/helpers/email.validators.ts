/** Returns a validator that rejects emails already present in the given list (case-insensitive). */
export function createDuplicateEmailValidator(
  existingEmails: string[],
): (value: string) => string | null {
  const normalised = new Set(existingEmails.map((e) => e.toLowerCase()));
  return (value: string): string | null =>
    normalised.has(value.trim().toLowerCase()) ? 'This user already has a role assigned.' : null;
}
