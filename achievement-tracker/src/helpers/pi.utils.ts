export function predictPiCode(
  startDate: Date,
  existingPeriods: readonly { code: string; startDate: string }[],
): string {
  const year = startDate.getFullYear();
  const shortYear = year % 100;
  const count = existingPeriods.filter(
    (pi) => new Date(pi.startDate).getFullYear() === year,
  ).length;
  return `PI-${shortYear}.${count + 1}`;
}
