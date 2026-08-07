export function predictPiCode(
  startDate: Date,
  existingPeriods: readonly { code: string }[],
): string {
  const shortYear = startDate.getFullYear() % 100;
  const prefix = `PI-${shortYear}.`;
  const usedNumbers = new Set(
    existingPeriods
      .filter((pi) => pi.code.startsWith(prefix))
      .map((pi) => Number(pi.code.slice(prefix.length)))
      .filter((n) => Number.isInteger(n) && n > 0),
  );
  let next = 1;
  while (usedNumbers.has(next)) next++;
  return `${prefix}${next}`;
}
