import { Directive, ElementRef, HostListener, inject } from '@angular/core';

/**
 * Restricts an input to letters, digits, and spaces.
 * The value may not start with a digit.
 *
 * Usage:
 *   <input autsAlphanumeric />
 */
@Directive({
  selector: '[autsAlphanumeric]',
  standalone: true,
})
export class AlphanumericDirective {
  private readonly el = inject(ElementRef<HTMLInputElement>);

  private readonly NAV_KEYS = new Set([
    'Backspace',
    'Delete',
    'Tab',
    'Escape',
    'Enter',
    'ArrowLeft',
    'ArrowRight',
    'ArrowUp',
    'ArrowDown',
    'Home',
    'End',
  ]);

  @HostListener('keydown', ['$event'])
  public onKeyDown(event: KeyboardEvent): void {
    if (this.NAV_KEYS.has(event.key)) return;
    if (
      (event.ctrlKey || event.metaKey) &&
      ['a', 'c', 'v', 'x', 'z'].includes(event.key.toLowerCase())
    )
      return;

    const isLetter = /^[a-zA-Z]$/.test(event.key);
    const isDigit = /^\d$/.test(event.key);
    const isSpace = event.key === ' ';

    if (!isLetter && !isDigit && !isSpace) {
      event.preventDefault();
      return;
    }

    if (isDigit && this.el.nativeElement.selectionStart === 0) {
      event.preventDefault();
    }
  }

  @HostListener('paste', ['$event'])
  public onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const raw = event.clipboardData?.getData('text/plain') ?? '';
    let cleaned = raw.replace(/[^a-zA-Z0-9 ]/g, '');

    const el = this.el.nativeElement;
    const start = el.selectionStart ?? el.value.length;

    if (start === 0) {
      cleaned = cleaned.replace(/^\d+/, '');
    }

    if (!cleaned) return;

    const end = el.selectionEnd ?? el.value.length;
    el.value = el.value.slice(0, start) + cleaned + el.value.slice(end);
    el.setSelectionRange(start + cleaned.length, start + cleaned.length);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
}
