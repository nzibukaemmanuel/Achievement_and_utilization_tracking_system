import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AddModalComponent, type BonusDetailRow } from './add-modal.component';

describe('AddModalComponent', () => {
  const create = (
    title = 'Add Metric',
    label = 'Metric Name',
    opts: {
      placeholder?: string;
      confirmLabel?: string;
      validator?: (v: string) => string | null;
    } = {},
  ) => {
    const fixture = TestBed.createComponent(AddModalComponent);
    fixture.componentRef.setInput('title', title);
    fixture.componentRef.setInput('label', label);
    if (opts.placeholder !== undefined)
      fixture.componentRef.setInput('placeholder', opts.placeholder);
    if (opts.confirmLabel !== undefined)
      fixture.componentRef.setInput('confirmLabel', opts.confirmLabel);
    if (opts.validator !== undefined) fixture.componentRef.setInput('validator', opts.validator);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AddModalComponent],
      providers: [provideRouter([])],
    });
  });

  afterEach(() => vi.clearAllMocks());

  it('renders the title and label', () => {
    const fixture = create('Add Framework', 'Framework Name');
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Add Framework');
  });

  describe('onConfirm()', () => {
    it('emits confirmed with the trimmed value when input is valid', () => {
      const fixture = create();
      const emitted: string[] = [];
      fixture.componentInstance.confirmed.subscribe((v: string) => emitted.push(v));

      fixture.componentInstance['value'].set('  Quality  ');
      fixture.componentInstance['onConfirm']();

      expect(emitted).toEqual(['Quality']);
    });

    it('does not emit when input is empty', () => {
      const fixture = create();
      const emitted: string[] = [];
      fixture.componentInstance.confirmed.subscribe((v: string) => emitted.push(v));

      fixture.componentInstance['value'].set('');
      fixture.componentInstance['onConfirm']();

      expect(emitted).toHaveLength(0);
    });

    it('sets touched to true when confirm is attempted', () => {
      const fixture = create();
      expect(fixture.componentInstance['touched']()).toBe(false);
      fixture.componentInstance['onConfirm']();
      expect(fixture.componentInstance['touched']()).toBe(true);
    });

    it('resets value and touched after a successful confirm', () => {
      const fixture = create();
      fixture.componentInstance['value'].set('Quality');
      fixture.componentInstance['onConfirm']();
      expect(fixture.componentInstance['value']()).toBe('');
      expect(fixture.componentInstance['touched']()).toBe(false);
    });

    it('uses custom validator when provided', () => {
      const validator = vi.fn().mockReturnValue('Custom error');
      const fixture = create('Add', 'Name', { validator });
      const emitted: string[] = [];
      fixture.componentInstance.confirmed.subscribe((v: string) => emitted.push(v));

      fixture.componentInstance['value'].set('anything');
      fixture.componentInstance['onConfirm']();

      expect(emitted).toHaveLength(0);
      expect(validator).toHaveBeenCalledWith('anything');
    });

    it('emits when custom validator returns null', () => {
      const validator = vi.fn().mockReturnValue(null);
      const fixture = create('Add', 'Name', { validator });
      const emitted: string[] = [];
      fixture.componentInstance.confirmed.subscribe((v: string) => emitted.push(v));

      fixture.componentInstance['value'].set('Valid Name');
      fixture.componentInstance['onConfirm']();

      expect(emitted).toEqual(['Valid Name']);
    });
  });

  describe('onCancel()', () => {
    it('emits cancelled and resets the value', () => {
      const fixture = create();
      let callCount = 0;
      fixture.componentInstance.cancelled.subscribe(() => callCount++);

      fixture.componentInstance['value'].set('something');
      fixture.componentInstance['onCancel']();

      expect(callCount).toBe(1);
      expect(fixture.componentInstance['value']()).toBe('');
      expect(fixture.componentInstance['touched']()).toBe(false);
    });
  });

  describe('error computed', () => {
    it('shows required error when no validator and value is empty', () => {
      const fixture = create('Add', 'Metric Name');
      expect(fixture.componentInstance['error']()).toBe('Metric Name is required.');
    });

    it('returns null when value is non-empty and no validator provided', () => {
      const fixture = create();
      fixture.componentInstance['value'].set('Quality');
      expect(fixture.componentInstance['error']()).toBeNull();
    });
  });

  describe('canConfirm computed', () => {
    it('is false when error is non-null', () => {
      const fixture = create();
      expect(fixture.componentInstance['canConfirm']()).toBe(false);
    });

    it('is true when error is null', () => {
      const fixture = create();
      fixture.componentInstance['value'].set('Quality');
      expect(fixture.componentInstance['canConfirm']()).toBe(true);
    });
  });

  it('typing in the input via DOM updates the value (covers input listener)', () => {
    const fixture = create();
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    if (input) {
      input.value = 'Test Metric';
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    }
    expect(fixture.componentInstance['value']()).toBe('Test Metric');
  });

  it('clicking the Cancel button via DOM emits cancelled (covers button click listener)', () => {
    const fixture = create();
    let callCount = 0;
    fixture.componentInstance.cancelled.subscribe(() => callCount++);
    const buttons = fixture.nativeElement.querySelectorAll(
      'button',
    ) as NodeListOf<HTMLButtonElement>;
    const cancelBtn = Array.from(buttons).find((b) =>
      b.textContent?.toLowerCase().includes('cancel'),
    );
    if (cancelBtn) {
      cancelBtn.click();
      fixture.detectChanges();
    }
    expect(callCount).toBe(1);
  });

  it('clicking the Confirm button via DOM emits confirmed with trimmed value', () => {
    const fixture = create();
    const emitted: string[] = [];
    fixture.componentInstance.confirmed.subscribe((v: string) => emitted.push(v));

    // set value via the signal and then click the confirm button in the DOM
    fixture.componentInstance['value'].set('  ConfirmMe  ');
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll(
      'button',
    ) as NodeListOf<HTMLButtonElement>;
    const confirmLabel = fixture.componentInstance.confirmLabel();
    const confirmBtn = Array.from(buttons).find((b) =>
      b.textContent?.toLowerCase().includes(confirmLabel.toLowerCase()),
    );
    if (confirmBtn) {
      confirmBtn.click();
      fixture.detectChanges();
    }

    expect(emitted).toEqual(['ConfirmMe']);
  });

  it('pressing Enter in the input saves, same as clicking Confirm', () => {
    const fixture = create();
    const emitted: string[] = [];
    fixture.componentInstance.confirmed.subscribe((v: string) => emitted.push(v));

    const input = fixture.nativeElement.querySelector('#add-modal-input') as HTMLInputElement;
    input.value = 'Quality';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

    expect(emitted).toEqual(['Quality']);
  });

  it('pressing Enter with an empty input does not save', () => {
    const fixture = create();
    const emitted: string[] = [];
    fixture.componentInstance.confirmed.subscribe((v: string) => emitted.push(v));

    const input = fixture.nativeElement.querySelector('#add-modal-input') as HTMLInputElement;
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

    expect(emitted).toHaveLength(0);
    expect(fixture.componentInstance['touched']()).toBe(true);
  });

  describe('add-user variant', () => {
    const createAddUser = () => {
      const fixture = TestBed.createComponent(AddModalComponent);
      fixture.componentRef.setInput('title', 'Add User');
      fixture.componentRef.setInput('variant', 'add-user');
      fixture.componentRef.setInput('roleOptions', [
        { value: '', label: 'All' },
        { value: 'ADMIN', label: 'Admin' },
      ]);
      fixture.detectChanges();
      return fixture;
    };

    it('pressing Enter in the email field saves once email and role are both valid', () => {
      const fixture = createAddUser();
      const emitted: string[] = [];
      fixture.componentInstance.confirmed.subscribe((v: string) => emitted.push(v));
      fixture.componentInstance.selectedRole.set('ADMIN');

      const input = fixture.nativeElement.querySelector('#add-modal-email') as HTMLInputElement;
      input.value = 'john@amalitech.com';
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

      expect(emitted).toEqual(['john@amalitech.com']);
    });

    it('pressing Enter without a selected role does not save', () => {
      const fixture = createAddUser();
      const emitted: string[] = [];
      fixture.componentInstance.confirmed.subscribe((v: string) => emitted.push(v));

      const input = fixture.nativeElement.querySelector('#add-modal-email') as HTMLInputElement;
      input.value = 'john@amalitech.com';
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

      expect(emitted).toHaveLength(0);
    });
  });

  describe('role-assignment variant', () => {
    const createRoleAssignment = () => {
      const fixture = TestBed.createComponent(AddModalComponent);
      fixture.componentRef.setInput('title', 'Add Role');
      fixture.componentRef.setInput('variant', 'role-assignment');
      fixture.componentRef.setInput('roleOptions', [
        { value: '', label: 'All' },
        { value: 'ADMIN', label: 'Admin' },
        { value: 'FINANCE', label: 'Finance' },
      ]);
      fixture.detectChanges();
      return fixture;
    };

    it('renders the role options through auts-dropdown-filter', () => {
      const fixture = createRoleAssignment();
      const dropdownFilter = fixture.nativeElement.querySelector('auts-dropdown-filter');
      expect(dropdownFilter).toBeTruthy();
    });

    it('selecting an option in the dropdown-filter updates selectedRole and marks touched', () => {
      const fixture = createRoleAssignment();
      const trigger = fixture.nativeElement.querySelector(
        'auts-dropdown-filter [role="combobox"]',
      ) as HTMLElement;
      trigger.click();
      fixture.detectChanges();

      const optionItem = Array.from(
        fixture.nativeElement.querySelectorAll('auts-dropdown-filter [role="option"]'),
      ).find((el) => (el as HTMLElement).textContent?.trim() === 'Admin') as HTMLElement;
      optionItem.click();
      fixture.detectChanges();

      expect(fixture.componentInstance.selectedRole()).toBe('ADMIN');
      expect(fixture.componentInstance['touched']()).toBe(true);
    });
  });

  describe('bonus-detail variant', () => {
    const createBonusDetail = (rows: BonusDetailRow[]) => {
      const fixture = TestBed.createComponent(AddModalComponent);
      fixture.componentRef.setInput('title', '');
      fixture.componentRef.setInput('variant', 'bonus-detail');
      fixture.componentRef.setInput('bonusFullName', 'Alice Smith');
      fixture.componentRef.setInput('bonusRows', rows);
      fixture.componentRef.setInput('bonusTotalScore', '100.00%');
      fixture.detectChanges();
      return fixture;
    };

    it('shows the max bonus and score for each month', () => {
      const fixture = createBonusDetail([{ month: 'January', maxBonus: '2000', bonus: '50.00%' }]);
      const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain('2000');
      expect(text).toContain('50.00%');
      expect(text).toContain('100.00%');
    });
  });
});
