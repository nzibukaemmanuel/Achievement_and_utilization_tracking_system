import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ConfirmDeleteModalComponent } from './confirm-delete-modal.component';

describe('ConfirmDeleteModalComponent', () => {
  const create = (message = 'Are you sure you want to delete this item?') => {
    const fixture = TestBed.createComponent(ConfirmDeleteModalComponent);
    fixture.componentRef.setInput('message', message);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ConfirmDeleteModalComponent],
      providers: [provideRouter([])],
    });
  });

  afterEach(() => vi.clearAllMocks());

  it('renders the message text', () => {
    const fixture = create('Delete this framework?');
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Delete this framework?');
  });

  describe('confirm()', () => {
    it('emits the confirmed output', () => {
      const fixture = create();
      let callCount = 0;
      fixture.componentInstance.confirmed.subscribe(() => callCount++);

      fixture.componentInstance.confirm();

      expect(callCount).toBe(1);
    });
  });

  describe('cancel()', () => {
    it('emits the cancelled output', () => {
      const fixture = create();
      let callCount = 0;
      fixture.componentInstance.cancelled.subscribe(() => callCount++);

      fixture.componentInstance.cancel();

      expect(callCount).toBe(1);
    });
  });

  it('clicking the Cancel button via DOM emits cancelled', () => {
    const fixture = create();
    let callCount = 0;
    fixture.componentInstance.cancelled.subscribe(() => callCount++);
    const cancelBtn = (fixture.nativeElement as HTMLElement).querySelector(
      'button',
    ) as HTMLButtonElement;
    if (cancelBtn) {
      cancelBtn.click();
      fixture.detectChanges();
    }
    expect(callCount).toBe(1);
  });

  it('pressing Escape emits cancelled', () => {
    const fixture = create();
    let callCount = 0;
    fixture.componentInstance.cancelled.subscribe(() => callCount++);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    expect(callCount).toBe(1);
  });

  describe('loading', () => {
    it('does not emit confirmed while loading', () => {
      const fixture = create();
      fixture.componentRef.setInput('loading', true);
      fixture.detectChanges();
      let callCount = 0;
      fixture.componentInstance.confirmed.subscribe(() => callCount++);

      fixture.componentInstance.confirm();

      expect(callCount).toBe(0);
    });

    it('does not emit cancelled while loading', () => {
      const fixture = create();
      fixture.componentRef.setInput('loading', true);
      fixture.detectChanges();
      let callCount = 0;
      fixture.componentInstance.cancelled.subscribe(() => callCount++);

      fixture.componentInstance.cancel();

      expect(callCount).toBe(0);
    });

    it('disables the confirm and cancel buttons', () => {
      const fixture = create();
      fixture.componentRef.setInput('loading', true);
      fixture.detectChanges();

      const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll('button');
      const disabledStates = Array.from(buttons).map((button) => button.disabled);

      expect(disabledStates.every(Boolean)).toBe(true);
    });
  });
});
