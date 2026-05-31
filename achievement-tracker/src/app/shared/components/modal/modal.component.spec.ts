import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ModalComponent } from './modal.component';

describe('ModalComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ModalComponent],
      providers: [provideRouter([])],
    });
  });

  const createFixture = (
    title: string,
    opts: {
      confirmLabel?: string;
      cancelLabel?: string;
      confirmDisabled?: boolean;
    } = {},
  ) => {
    const fixture = TestBed.createComponent(ModalComponent);
    fixture.componentRef.setInput('title', title);
    if (opts.confirmLabel !== undefined) {
      fixture.componentRef.setInput('confirmLabel', opts.confirmLabel);
    }
    if (opts.cancelLabel !== undefined) {
      fixture.componentRef.setInput('cancelLabel', opts.cancelLabel);
    }
    if (opts.confirmDisabled !== undefined) {
      fixture.componentRef.setInput('confirmDisabled', opts.confirmDisabled);
    }
    fixture.detectChanges();
    return fixture;
  };

  it('renders a backdrop overlay', () => {
    const fixture = createFixture('My Modal');
    const el: HTMLElement = fixture.nativeElement;
    // The backdrop is the first fixed div
    const backdrop = el.querySelector('div.fixed');
    expect(backdrop).toBeTruthy();
  });

  it('displays the title in the modal header', () => {
    const fixture = createFixture('Create new PI');
    const heading = fixture.nativeElement.querySelector('h2') as HTMLElement;
    expect(heading.textContent?.trim()).toBe('Create new PI');
  });

  it('renders a dialog element with open attribute', () => {
    const fixture = createFixture('Test Dialog');
    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    expect(dialog).toBeTruthy();
    expect(dialog.hasAttribute('open')).toBe(true);
  });

  it('emits confirmed when confirm button is clicked', () => {
    const fixture = createFixture('My Modal');
    const component = fixture.componentInstance;
    const emitted: void[] = [];
    component.confirmed.subscribe(() => emitted.push(undefined));

    component['onConfirm']();

    expect(emitted).toHaveLength(1);
  });

  it('emits cancelled when cancel button is clicked', () => {
    const fixture = createFixture('My Modal');
    const component = fixture.componentInstance;
    const emitted: void[] = [];
    component.cancelled.subscribe(() => emitted.push(undefined));

    component['onCancel']();

    expect(emitted).toHaveLength(1);
  });

  it('clicking the Confirm and Cancel buttons via DOM emits respective events', () => {
    const fixture = createFixture('My Modal');
    const component = fixture.componentInstance;
    const confirmed: void[] = [];
    const cancelled: void[] = [];
    component.confirmed.subscribe(() => confirmed.push(undefined));
    component.cancelled.subscribe(() => cancelled.push(undefined));

    const buttons = fixture.nativeElement.querySelectorAll(
      'button',
    ) as NodeListOf<HTMLButtonElement>;
    const confirmBtn = Array.from(buttons).find((b) =>
      b.textContent?.toLowerCase().includes('save'),
    );
    const cancelBtn = Array.from(buttons).find((b) =>
      b.textContent?.toLowerCase().includes('cancel'),
    );

    if (confirmBtn) {
      confirmBtn.click();
      fixture.detectChanges();
    }
    if (cancelBtn) {
      cancelBtn.click();
      fixture.detectChanges();
    }

    expect(confirmed).toHaveLength(1);
    expect(cancelled).toHaveLength(1);
  });

  it('uses default confirm label "Save"', () => {
    const fixture = createFixture('My Modal');
    expect(fixture.componentInstance.confirmLabel()).toBe('Save');
  });

  it('uses default cancel label "Cancel"', () => {
    const fixture = createFixture('My Modal');
    expect(fixture.componentInstance.cancelLabel()).toBe('Cancel');
  });

  it('uses custom confirm and cancel labels when provided', () => {
    const fixture = createFixture('My Modal', {
      confirmLabel: 'Submit',
      cancelLabel: 'Back',
    });
    expect(fixture.componentInstance.confirmLabel()).toBe('Submit');
    expect(fixture.componentInstance.cancelLabel()).toBe('Back');
  });

  it('reflects confirmDisabled input', () => {
    const fixture = createFixture('My Modal', { confirmDisabled: true });
    expect(fixture.componentInstance.confirmDisabled()).toBe(true);
  });

  it('confirmDisabled defaults to false', () => {
    const fixture = createFixture('My Modal');
    expect(fixture.componentInstance.confirmDisabled()).toBe(false);
  });

  it('title input is accessible via the title() signal', () => {
    const fixture = createFixture('Accessible Title');
    expect(fixture.componentInstance.title()).toBe('Accessible Title');
  });
});
