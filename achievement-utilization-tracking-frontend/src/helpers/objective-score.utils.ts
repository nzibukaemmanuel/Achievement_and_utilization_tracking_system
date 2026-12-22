/**
 * Drops a trailing "%" from an uploaded objective score ("85%" becomes "85"), because the score
 * is stored and sent as a plain number, but spreadsheets commonly hold it as a percentage.
 */
export function normalizeObjectiveScore(raw: string | undefined): string {
  return (raw ?? '').trim().replace(/%$/, '').trim();
}

/** Reads an objective score as a number, ignoring a trailing "%". NaN if empty or not a number. */
export function parseObjectiveScore(raw: string | undefined): number {
  const text = normalizeObjectiveScore(raw);
  return text === '' ? Number.NaN : Number(text);
}
