/** Formats a local calendar date as YYYY-MM-DD without shifting it through UTC. */
export const toLocalIsoDate = (date: Date): string => {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

export const formatStartDate = (iso: string): string => {
  const [year, month, day] = iso.split('T')[0].split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

export const formatMonthYear = (iso: string): string => {
  const [year, month] = iso.split('T')[0].split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
  });
};

export const shortMonth = (iso: string): string => {
  const [y, m, d] = iso.split('T')[0].split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { month: 'short' });
};

export const formatDateLong = (isoDate: string): string =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(isoDate),
  );

export const formatDateShort = (isoDate: string): string =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(isoDate),
  );

export const isJavaDateArray = (v: unknown[]): boolean => {
  if (v.length < 3) return false;
  if (!v.every((n) => typeof n === 'number')) return false;
  const [year, month, day] = v;
  return year >= 1000 && month >= 1 && month <= 12 && day >= 1 && day <= 31;
};

export const formatJavaDateArray = (parts: number[]): string => {
  const [year, month, day] = parts;
  const date = new Date(year, month - 1, day);
  const d = date.getDate();
  const suffixes: Record<number, string> = { 1: 'st', 2: 'nd', 3: 'rd' };
  const th = d >= 11 && d <= 13 ? 'th' : (suffixes[d % 10] ?? 'th');
  const monthName = date.toLocaleDateString('en-GB', { month: 'long' });
  return `${d}${th} ${monthName} ${year}`;
};

/** Reads a YYYY-MM-DD string as a local calendar date, without shifting it through UTC. */
export const fromLocalIsoDate = (iso: string): Date => {
  const [year, month, day] = iso.split('T')[0].split('-').map(Number);
  return new Date(year, month - 1, day);
};

/** A moment with its time, e.g. "26 Nov 2026, 10:14", in the viewer's time zone. */
export const formatDateTime = (isoDateTime: string): string =>
  new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(isoDateTime));
