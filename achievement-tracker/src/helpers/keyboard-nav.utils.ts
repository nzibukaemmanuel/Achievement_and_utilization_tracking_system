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

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Focusable, visible descendants of `container`, in DOM/tab order. Used to move focus into a dialog on open and to trap `Tab` within it. */
export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => el.offsetParent !== null,
  );
}

/** Moves focus to the sibling matching `selector` one step in `direction` (wrapping around), for arrow-key navigation within a menu/listbox. */
export function focusSibling(
  container: HTMLElement,
  current: HTMLElement,
  selector: string,
  direction: 1 | -1,
): boolean {
  const matches = Array.from(container.querySelectorAll<HTMLElement>(selector));
  if (matches.length === 0) return false;

  const index = matches.indexOf(current);
  const nextIndex = index === -1 ? 0 : (index + direction + matches.length) % matches.length;
  matches[nextIndex].focus();
  return true;
}

export type GridNavKey = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight' | 'Home' | 'End';

/**
 * Moves focus to the sibling matching `selector` one cell in the direction of `key`, for
 * arrow-key navigation within a fixed-column grid (a calendar's day/month/year picker, for
 * example). Clamps at the grid's edges rather than wrapping. `Home`/`End` jump to the start/end
 * of the current row. Returns false (and leaves focus untouched) when `current` isn't found
 * among the matches or the move would stay on the same cell.
 */
export function focusGridSibling(
  container: HTMLElement,
  current: HTMLElement,
  selector: string,
  columns: number,
  key: GridNavKey,
): boolean {
  const matches = Array.from(container.querySelectorAll<HTMLElement>(selector));
  const index = matches.indexOf(current);
  if (index === -1) return false;

  const rowStart = index - (index % columns);
  const rowEnd = Math.min(rowStart + columns - 1, matches.length - 1);

  let nextIndex = index;
  switch (key) {
    case 'ArrowRight':
      nextIndex = Math.min(index + 1, matches.length - 1);
      break;
    case 'ArrowLeft':
      nextIndex = Math.max(index - 1, 0);
      break;
    case 'ArrowDown':
      nextIndex = Math.min(index + columns, matches.length - 1);
      break;
    case 'ArrowUp':
      nextIndex = Math.max(index - columns, 0);
      break;
    case 'Home':
      nextIndex = rowStart;
      break;
    case 'End':
      nextIndex = rowEnd;
      break;
  }

  if (nextIndex === index) return false;
  matches[nextIndex].focus();
  return true;
}
