import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NumericOnlyDirective } from './numeric-only.directive';

@Component({
  template: `<input autsNumericOnly [allowDecimal]="allowDecimal" [allowPercent]="allowPercent" />`,
  imports: [NumericOnlyDirective],
  standalone: true,
})
class TestHostComponent {
  public allowDecimal = true;
  public allowPercent = false;
}

const keyEvent = (key: string, ctrl = false, meta = false): KeyboardEvent =>
  new KeyboardEvent('keydown', {
    key,
    ctrlKey: ctrl,
    metaKey: meta,
    bubbles: true,
    cancelable: true,
  });

// Creates a ClipboardEvent polyfill-safe paste event with custom clipboardData
const pasteEvent = (text: string): Event => {
  const event = new Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'clipboardData', {
    value: { getData: () => text },
    writable: false,
  });
  return event;
};

describe('NumericOnlyDirective', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TestHostComponent] });
  });

  // Helper: set properties BEFORE the first detectChanges to avoid ECAIBCHKE
  const createInput = (allowDecimal = true, allowPercent = false): HTMLInputElement => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.componentInstance.allowDecimal = allowDecimal;
    fixture.componentInstance.allowPercent = allowPercent;
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('input') as HTMLInputElement;
  };

  describe('keydown filtering', () => {
    it('allows digit keys through', () => {
      const input = createInput();
      const event = keyEvent('5');
      input.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });

    it('blocks alphabetic keys', () => {
      const input = createInput();
      const event = keyEvent('a');
      input.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    });

    it('allows navigation keys (Backspace, Delete, Tab, etc.)', () => {
      const input = createInput();
      for (const key of [
        'Backspace',
        'Delete',
        'Tab',
        'Escape',
        'Enter',
        'ArrowLeft',
        'ArrowRight',
        'Home',
        'End',
      ]) {
        const event = keyEvent(key);
        input.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(false);
      }
    });

    it('allows ctrl+c/v/a/x/z shortcuts', () => {
      const input = createInput();
      for (const key of ['c', 'v', 'a', 'x', 'z']) {
        const event = keyEvent(key, true);
        input.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(false);
      }
    });

    it('allows meta+c/v shortcuts', () => {
      const input = createInput();
      const event = keyEvent('c', false, true);
      input.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });

    it('allows decimal point when allowDecimal is true', () => {
      const input = createInput(true);
      const event = keyEvent('.');
      input.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });

    it('blocks decimal point when allowDecimal is false', () => {
      const input = createInput(false);
      const event = keyEvent('.');
      input.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    });

    it('allows % when allowPercent is true', () => {
      const input = createInput(true, true);
      const event = keyEvent('%');
      input.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });

    it('blocks % when allowPercent is false', () => {
      const input = createInput(true, false);
      const event = keyEvent('%');
      input.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    });
  });

  describe('paste filtering', () => {
    it('strips non-numeric characters from pasted text', () => {
      const input = createInput();
      input.value = '';
      input.dispatchEvent(pasteEvent('abc123'));
      expect(input.value).toBe('123');
    });

    it('preserves decimal point when allowDecimal is true', () => {
      const input = createInput(true);
      input.value = '';
      input.dispatchEvent(pasteEvent('1.5'));
      expect(input.value).toBe('1.5');
    });

    it('strips decimal point when allowDecimal is false', () => {
      const input = createInput(false);
      input.value = '';
      input.dispatchEvent(pasteEvent('1.5'));
      expect(input.value).toBe('15');
    });

    it('preserves % when allowPercent is true', () => {
      const input = createInput(true, true);
      input.value = '';
      input.dispatchEvent(pasteEvent('50%'));
      expect(input.value).toBe('50%');
    });

    it('does nothing when pasted text has no valid characters', () => {
      const input = createInput();
      input.value = 'original';
      input.dispatchEvent(pasteEvent('abc'));
      expect(input.value).toBe('original');
    });

    it('inserts cleaned text at cursor position', () => {
      const input = createInput();
      input.value = '100';
      input.setSelectionRange(1, 2);
      input.dispatchEvent(pasteEvent('5x5'));
      expect(input.value).toBe('1550');
    });

    it('fires an input event after paste', () => {
      const input = createInput();
      let fired = false;
      input.addEventListener('input', () => (fired = true));
      input.value = '';
      input.dispatchEvent(pasteEvent('42'));
      expect(fired).toBe(true);
    });
  });
});
