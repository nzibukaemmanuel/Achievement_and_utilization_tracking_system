export function toInitials(fullName: string | null | undefined): string {
  if (!fullName) return '?';
  const parts = fullName.trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return parts[0].substring(0, 2).toUpperCase();
}

/** Converts a camelCase or PascalCase key to a readable title.
 *  e.g. "piPeriodId" → "Pi Period ID", "scoreCount" → "Score Count" */
export function camelToTitle(key: string): string {
  // Split on transitions: lowercase→uppercase, letter→digit, digit→letter
  const words = key
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([A-Za-z])(\d)/g, '$1 $2')
    .replace(/(\d)([A-Za-z])/g, '$1 $2')
    .split(' ');

  return words
    .map((word) => {
      // Keep known acronyms fully uppercase
      if (/^(id|url|api|ui|pi)$/i.test(word)) return word.toUpperCase();
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}
