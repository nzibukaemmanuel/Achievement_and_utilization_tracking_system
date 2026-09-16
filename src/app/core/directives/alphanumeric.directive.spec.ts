import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AlphanumericDirective } from './alphanumeric.directive';

@Component({
  template: `<input autsAlphanumeric />`,
  imports: [AlphanumericDirective],
  standalone: true,
})
class TestHostComponent {}

const keyEvent = (key: string, ctrl = false, meta = false): KeyboardEvent =>
  new KeyboardEvent('keydown', {
    key,
    ctrlKey: ctrl,
    metaKey: meta,
    bubbles: true,
    cancelable: true,
  });

const pasteEvent = (text: string): Event => {
  const event = new Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'clipboardData', {
    value: { getData: () => text },
    writable: false,
  });
  return event;
};

describe('AlphanumericDirective', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TestHostComponent] });
  });

  const createInput = (): HTMLInputElement => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('input') as HTMLInputElement;
  };

  describe('keydown filtering', () => {
    it('allows letter keys', () => {
      const input = createInput();
      const event = keyEvent('a');
      input.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });

    it('allows digit keys when cursor is not at position 0', () => {
      const input = createInput();
      input.value = 'abc';
      input.setSelectionRange(3, 3);
      const event = keyEvent('5');
      input.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });

    it('blocks a digit key when cursor is at position 0', () => {
      const input = createInput();
      input.value = '';
      input.setSelectionRange(0, 0);
      const event = keyEvent('3');
      input.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    });

    it('allows space', () => {
      const input = createInput();
      const event = keyEvent(' ');
      input.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });

    it('blocks symbol keys', () => {
      const input = createInput();
      for (const key of ['@', '#', '$', '!', '-', '_', '.']) {
        const event = keyEvent(key);
        input.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
      }
    });

    it('allows navigation keys', () => {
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

    it('allows ctrl/meta clipboard shortcuts', () => {
      const input = createInput();
      for (const key of ['c', 'v', 'a', 'x', 'z']) {
        const ctrlEvent = keyEvent(key, true);
        input.dispatchEvent(ctrlEvent);
        expect(ctrlEvent.defaultPrevented).toBe(false);

        const metaEvent = keyEvent(key, false, true);
        input.dispatchEvent(metaEvent);
        expect(metaEvent.defaultPrevented).toBe(false);
      }
    });
  });

  describe('paste filtering', () => {
    it('strips symbol characters from pasted text', () => {
      const input = createInput();
      input.value = 'abc';
      input.setSelectionRange(3, 3);
      input.dispatchEvent(pasteEvent('hello@world'));
      expect(input.value).toBe('abchelloworld');
    });

    it('strips leading digits when pasting at position 0', () => {
      const input = createInput();
      input.value = '';
      input.setSelectionRange(0, 0);
      input.dispatchEvent(pasteEvent('123abc'));
      expect(input.value).toBe('abc');
    });

    it('allows digits mid-string when pasting not at position 0', () => {
      const input = createInput();
      input.value = 'abc';
      input.setSelectionRange(3, 3);
      input.dispatchEvent(pasteEvent('123'));
      expect(input.value).toBe('abc123');
    });

    it('does nothing when cleaned paste is empty', () => {
      const input = createInput();
      input.value = 'abc';
      input.dispatchEvent(pasteEvent('###'));
      expect(input.value).toBe('abc');
    });

    it('fires an input event after paste', () => {
      const input = createInput();
      let fired = false;
      input.addEventListener('input', () => (fired = true));
      input.value = '';
      input.setSelectionRange(0, 0);
      input.dispatchEvent(pasteEvent('abc'));
      expect(fired).toBe(true);
    });
  });
});
