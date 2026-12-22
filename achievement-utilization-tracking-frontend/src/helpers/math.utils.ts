/** Rounds to 2 decimal places, avoiding IEEE 754 drift (e.g. 0.08 * 6 = 0.48000000000000004). */
export function roundWeight(n: number): number {
  return Math.round(n * 100) / 100;
}

export function formatPercent(value: number | null | undefined): string {
  return value === null || value === undefined ? '-' : `${value}%`;
}
