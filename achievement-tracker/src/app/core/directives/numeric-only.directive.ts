import { Directive, ElementRef, HostListener, Input, inject } from '@angular/core';
import { NAV_KEYS } from './directive-keys.data';

/**
 * Restricts an input to numeric characters only.
 * Handles keydown (prevents bad keys) and paste (strips bad chars).
 *
 * Usage:
 *   <input autsNumericOnly />                  ← integers + decimals
 *   <input autsNumericOnly [allowDecimal]="false" />  ← integers only
 *   <input autsNumericOnly [allowPercent]="true" />   ← allows trailing %
 */
@Directive({
  selector: '[autsNumericOnly]',
  standalone: true,
})
export class NumericOnlyDirective {
  /** Allow a single decimal point (default: true). */
  @Input() public allowDecimal = true;
  /** Allow the % character — for score fields that display a percentage suffix. */
  @Input() public allowPercent = false;

  private readonly el = inject(ElementRef<HTMLInputElement>);

  @HostListener('keydown', ['$event'])
  public onKeyDown(event: KeyboardEvent): void {
    if (NAV_KEYS.has(event.key)) return;
    if (
      (event.ctrlKey || event.metaKey) &&
      ['a', 'c', 'v', 'x', 'z'].includes(event.key.toLowerCase())
    )
      return;
    if (/^\d$/.test(event.key)) return;
    if (this.allowDecimal && event.key === '.') return;
    if (this.allowPercent && event.key === '%' && !this.el.nativeElement.value.includes('%'))
      return;
    event.preventDefault();
  }

  @HostListener('paste', ['$event'])
  public onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const raw = event.clipboardData?.getData('text/plain') ?? '';
    const pattern = new RegExp(
      String.raw`[^\d${this.allowDecimal ? '.' : ''}${this.allowPercent ? '%' : ''}]`,
      'g',
    );
    const cleaned = raw.replace(pattern, '');
    if (!cleaned) return;

    const el = this.el.nativeElement;
    if (el.selectionStart === null) {
      // type="number" and similar inputs don't support selection APIs — just replace the value.
      el.value = cleaned;
    } else {
      const start = el.selectionStart;
      const end = el.selectionEnd ?? el.value.length;
      el.value = el.value.slice(0, start) + cleaned + el.value.slice(end);
      el.setSelectionRange(start + cleaned.length, start + cleaned.length);
    }
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
}
