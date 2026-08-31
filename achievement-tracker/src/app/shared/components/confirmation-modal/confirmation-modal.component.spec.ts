import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ConfirmationModalComponent } from './confirmation-modal.component';

describe('ConfirmationModalComponent', () => {
  const create = (title = 'Finalize Bonus Data?', message = 'This locks everything.') => {
    const fixture = TestBed.createComponent(ConfirmationModalComponent);
    fixture.componentRef.setInput('title', title);
    fixture.componentRef.setInput('message', message);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ConfirmationModalComponent],
      providers: [provideRouter([])],
    });
  });

  afterEach(() => vi.clearAllMocks());

  it('renders the title and message text', () => {
    const fixture = create('Delete this framework?', 'This cannot be undone.');
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Delete this framework?');
    expect(text).toContain('This cannot be undone.');
  });

  it('omits the heading when title is not set, falling back to aria-label', () => {
    const fixture = TestBed.createComponent(ConfirmationModalComponent);
    fixture.componentRef.setInput('message', 'This cannot be undone.');
    fixture.detectChanges();
    const nativeElement = fixture.nativeElement as HTMLElement;
    expect(nativeElement.querySelector('h2')).toBeNull();
    const dialog = nativeElement.querySelector('dialog') as HTMLElement;
    expect(dialog.getAttribute('aria-labelledby')).toBeNull();
    expect(dialog.getAttribute('aria-label')).toBe('This cannot be undone.');
  });

  it('defaults to the info icon, "Confirm"/"Cancel" labels, and a primary confirm button', () => {
    const fixture = create();
    const nativeElement = fixture.nativeElement as HTMLElement;
    const iconSpan = nativeElement.querySelector('dialog > auts-icon span') as HTMLElement;
    expect(iconSpan.style.maskImage).toContain('info.svg');
    const buttons = Array.from(nativeElement.querySelectorAll('dialog button'));
    const confirmButton = buttons.find((button) => button.textContent?.includes('Confirm'));
    expect(confirmButton?.className).toContain('bg-brandDarkBlue');
    expect(buttons.some((button) => button.textContent?.includes('Cancel'))).toBe(true);
  });

  it('renders a custom icon, labels, and confirm variant', () => {
    const fixture = create();
    fixture.componentRef.setInput('icon', 'lock');
    fixture.componentRef.setInput('confirmLabel', 'Finalize Data');
    fixture.componentRef.setInput('cancelLabel', 'No, Cancel');
    fixture.componentRef.setInput('confirmVariant', 'danger');
    fixture.detectChanges();
    const nativeElement = fixture.nativeElement as HTMLElement;
    const iconSpan = nativeElement.querySelector('dialog > auts-icon span') as HTMLElement;
    expect(iconSpan.style.maskImage).toContain('lock.svg');
    const buttons = Array.from(nativeElement.querySelectorAll('dialog button'));
    const confirmButton = buttons.find((button) => button.textContent?.includes('Finalize Data'));
    expect(confirmButton?.className).toContain('bg-danger');
    expect(buttons.some((button) => button.textContent?.includes('No, Cancel'))).toBe(true);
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

  it('clicking the close "X" button emits cancelled', () => {
    const fixture = create();
    let callCount = 0;
    fixture.componentInstance.cancelled.subscribe(() => callCount++);
    const closeBtn = (fixture.nativeElement as HTMLElement).querySelector(
      'button[aria-label="Close modal"]',
    ) as HTMLButtonElement;
    closeBtn.click();
    fixture.detectChanges();
    expect(callCount).toBe(1);
  });

  it('clicking the Cancel button via DOM emits cancelled', () => {
    const fixture = create();
    let callCount = 0;
    fixture.componentInstance.cancelled.subscribe(() => callCount++);
    const buttons = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('dialog button'),
    );
    const cancelBtn = buttons.find((button) =>
      button.textContent?.includes('Cancel'),
    ) as HTMLButtonElement;
    cancelBtn.click();
    fixture.detectChanges();
    expect(callCount).toBe(1);
  });

  it('pressing Escape emits cancelled', () => {
    const fixture = create();
    let callCount = 0;
    fixture.componentInstance.cancelled.subscribe(() => callCount++);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    expect(callCount).toBe(1);
  });

  it('clicking outside the dialog emits cancelled', () => {
    const fixture = create();
    let callCount = 0;
    fixture.componentInstance.cancelled.subscribe(() => callCount++);
    const backdrop = (fixture.nativeElement as HTMLElement).querySelector(
      'div.fixed',
    ) as HTMLElement;
    backdrop.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(callCount).toBe(1);
  });
});
