export function focusNextMatch(
  container: HTMLElement,
  current: HTMLElement,
  selector: string,
): boolean {
  const matches = Array.from(container.querySelectorAll<HTMLElement>(selector));
  const index = matches.indexOf(current);
  if (index === -1 || index === matches.length - 1) return false;

  const next = matches[index + 1];
  next.focus();
  if (next instanceof HTMLInputElement) next.select();
  return true;
}
