import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { vi } from 'vitest';
import { BonusConfigurationPageComponent } from './bonus-configuration-page.component';
import { BonusConfigurationStore } from '@store/bonus-configuration.store';
import { BonusConfigurationActionsService } from '@core/services/bonus-configuration/bonus-configuration-actions.service';
import { UserService } from '@core/services/user/user.service';
import { AmountField } from '@core/enums/amount-field.enum';
import { SeniorityLevel } from '@core/types/seniority-level.types';
import type { BonusConfigEntry } from '@core/types/bonus-configuration.types';

const ENTRY_A: BonusConfigEntry = {
  id: 'lvl-1',
  name: 'Junior',
  country: null,
  clientBillableAmt: 100,
  clientNonBillableAmt: 50,
  internalApprovedAmt: 75,
  bonusEligible: true,
};

describe('BonusConfigurationPageComponent', () => {
  let mockStore: {
    entries: ReturnType<typeof signal<BonusConfigEntry[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
    saveAll: ReturnType<typeof vi.fn>;
    setBonusEligible: ReturnType<typeof vi.fn>;
  };
  let mockActions: {
    saving: ReturnType<typeof signal<boolean>>;
    hasChanges: ReturnType<typeof signal<boolean>>;
    saveCounter: ReturnType<typeof signal<number>>;
    cancelCounter: ReturnType<typeof signal<number>>;
    editing: ReturnType<typeof signal<boolean>>;
  };

  beforeEach(() => {
    mockStore = {
      entries: signal<BonusConfigEntry[]>([]),
      loading: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
      saveAll: vi.fn().mockResolvedValue(undefined),
      setBonusEligible: vi.fn().mockResolvedValue(undefined),
    };
    mockActions = {
      saving: signal(false),
      hasChanges: signal(false),
      saveCounter: signal(0),
      cancelCounter: signal(0),
      editing: signal(false),
    };

    TestBed.configureTestingModule({
      imports: [BonusConfigurationPageComponent],
      providers: [
        { provide: BonusConfigurationActionsService, useValue: mockActions },
        { provide: UserService, useValue: { role: signal('ADMIN') } },
        { provide: ActivatedRoute, useValue: {} },
      ],
    });
    TestBed.overrideComponent(BonusConfigurationPageComponent, {
      set: { providers: [{ provide: BonusConfigurationStore, useValue: mockStore }] },
    });
  });

  afterEach(() => vi.clearAllMocks());

  it('creates successfully', () => {
    const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('resets editing to false on ngOnInit', () => {
    const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
    mockActions.editing.set(true);
    fixture.componentInstance.ngOnInit();
    expect(mockActions.editing()).toBe(false);
  });

  describe('pagination', () => {
    it('currentPage starts at 1', () => {
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      expect(fixture.componentInstance['currentPage']()).toBe(1);
    });

    it('onPrevPage does not go below 1 when already on first page', () => {
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      const comp = fixture.componentInstance;
      comp['onPrevPage']();
      expect(comp['currentPage']()).toBe(1);
    });

    it('onNextPage does not advance past the last page', () => {
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      const comp = fixture.componentInstance;
      comp['onNextPage']();
      expect(comp['currentPage']()).toBe(1);
    });

    it('onPageClick sets currentPage to the given page', () => {
      mockStore.entries.set(new Array(15).fill(ENTRY_A));
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      const comp = fixture.componentInstance;
      comp['onPageClick'](2);
      expect(comp['currentPage']()).toBe(2);
    });

    it('onPrevPage decrements the page when past the first', () => {
      mockStore.entries.set(new Array(15).fill(ENTRY_A));
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      const comp = fixture.componentInstance;
      comp['onPageClick'](2);
      comp['onPrevPage']();
      expect(comp['currentPage']()).toBe(1);
    });

    it('onNextPage increments the page when more pages exist', () => {
      mockStore.entries.set(new Array(15).fill(ENTRY_A));
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      const comp = fixture.componentInstance;
      comp['onNextPage']();
      expect(comp['currentPage']()).toBe(2);
    });
  });

  describe('form helpers', () => {
    it('getFormValue returns empty string for an unknown id', () => {
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      expect(fixture.componentInstance['getFormValue']('unknown', AmountField.ClientBillable)).toBe(
        '',
      );
    });

    it('getFieldError returns null for an unknown id', () => {
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      expect(
        fixture.componentInstance['getFieldError']('unknown', AmountField.ClientBillable),
      ).toBeNull();
    });

    it('updateAmountField stores the entered value', () => {
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      const comp = fixture.componentInstance;
      const event = { target: { value: '500' } } as unknown as Event;
      comp['updateAmountField']('lvl-1', AmountField.ClientBillable, event);
      expect(comp['getFormValue']('lvl-1', AmountField.ClientBillable)).toBe('500');
    });

    it('updateAmountField sets an error for a negative number', () => {
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      const comp = fixture.componentInstance;
      const event = { target: { value: '-5' } } as unknown as Event;
      comp['updateAmountField']('lvl-1', AmountField.ClientBillable, event);
      expect(comp['getFieldError']('lvl-1', AmountField.ClientBillable)).toBe(
        'Amount cannot be negative',
      );
    });

    it('updateAmountField sets an error for a decimal number', () => {
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      const comp = fixture.componentInstance;
      const event = { target: { value: '1.5' } } as unknown as Event;
      comp['updateAmountField']('lvl-1', AmountField.ClientBillable, event);
      expect(comp['getFieldError']('lvl-1', AmountField.ClientBillable)).toBe(
        'Amount must be a whole number',
      );
    });

    it('updateAmountField sets an error for a non-numeric value', () => {
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      const comp = fixture.componentInstance;
      const event = { target: { value: 'abc' } } as unknown as Event;
      comp['updateAmountField']('lvl-1', AmountField.ClientBillable, event);
      expect(comp['getFieldError']('lvl-1', AmountField.ClientBillable)).toBe(
        'Enter a valid number',
      );
    });

    it('updateAmountField clears a previous error when a valid value is entered', () => {
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      const comp = fixture.componentInstance;
      comp['updateAmountField']('lvl-1', AmountField.ClientBillable, {
        target: { value: '-1' },
      } as unknown as Event);
      comp['updateAmountField']('lvl-1', AmountField.ClientBillable, {
        target: { value: '200' },
      } as unknown as Event);
      expect(comp['getFieldError']('lvl-1', AmountField.ClientBillable)).toBeNull();
    });

    it('updateAmountField sets a required error for an empty value', () => {
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      const comp = fixture.componentInstance;
      const event = { target: { value: '' } } as unknown as Event;
      comp['updateAmountField']('lvl-1', AmountField.ClientBillable, event);
      expect(comp['getFieldError']('lvl-1', AmountField.ClientBillable)).toBe(
        'This field is required',
      );
    });

    it('updateAmountField sets an error when amount exceeds maximum', () => {
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      const comp = fixture.componentInstance;
      const event = { target: { value: '100000000' } } as unknown as Event;
      comp['updateAmountField']('lvl-1', AmountField.ClientBillable, event);
      expect(comp['getFieldError']('lvl-1', AmountField.ClientBillable)).toBe(
        'Amount cannot exceed 99,999,999',
      );
    });
  });

  describe('computed signals', () => {
    it('hasEntries is false when entries are empty', () => {
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      expect(fixture.componentInstance['hasEntries']()).toBe(false);
    });

    it('hasEntries is true when entries are populated', () => {
      mockStore.entries.set([ENTRY_A]);
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      expect(fixture.componentInstance['hasEntries']()).toBe(true);
    });

    it('totalItems reflects the number of entries', () => {
      mockStore.entries.set([ENTRY_A, ENTRY_A]);
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      expect(fixture.componentInstance['totalItems']()).toBe(2);
    });

    it('totalPages is 1 when there are no entries', () => {
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      expect(fixture.componentInstance['totalPages']()).toBe(1);
    });

    it('totalPages increases with more entries than the page size', () => {
      mockStore.entries.set(new Array(15).fill(ENTRY_A));
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      expect(fixture.componentInstance['totalPages']()).toBe(2);
    });

    it('paginatedEntries returns the first page of entries', () => {
      mockStore.entries.set(new Array(15).fill(ENTRY_A));
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      expect(fixture.componentInstance['paginatedEntries']()).toHaveLength(10);
    });
  });

  describe('effects', () => {
    it('form is initialised from entries after flushing effects', () => {
      mockStore.entries.set([ENTRY_A]);
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      fixture.detectChanges();
      expect(fixture.componentInstance['getFormValue']('lvl-1', AmountField.ClientBillable)).toBe(
        '100',
      );
    });

    it('form initialisation maps null amounts to empty string', () => {
      mockStore.entries.set([{ ...ENTRY_A, clientBillableAmt: null }]);
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      fixture.detectChanges();
      expect(fixture.componentInstance['getFormValue']('lvl-1', AmountField.ClientBillable)).toBe(
        '',
      );
    });

    it('resetForm restores values to the stored entries after cancelCounter increments', async () => {
      mockStore.entries.set([ENTRY_A]);
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      comp['updateAmountField']('lvl-1', AmountField.ClientBillable, {
        target: { value: '999' },
      } as unknown as Event);
      mockActions.cancelCounter.set(1);
      fixture.detectChanges();
      expect(comp['getFormValue']('lvl-1', AmountField.ClientBillable)).toBe('100');
    });

    it('handleSave calls store.saveAll when there are valid dirty changes', async () => {
      mockStore.entries.set([ENTRY_A]);
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      comp['updateAmountField']('lvl-1', AmountField.ClientBillable, {
        target: { value: '200' },
      } as unknown as Event);
      mockActions.saveCounter.set(1);
      fixture.detectChanges();
      await Promise.resolve();
      expect(mockStore.saveAll).toHaveBeenCalled();
    });

    it('handleSave does not call store.saveAll when there are no dirty changes', async () => {
      expect.assertions(2);
      mockStore.entries.set([ENTRY_A]);
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      fixture.detectChanges();
      mockActions.saveCounter.set(1);
      fixture.detectChanges();
      await Promise.resolve();
      expect(mockStore.saveAll).not.toHaveBeenCalled();
      expect(fixture.componentInstance['getFormValue']('lvl-1', AmountField.ClientBillable)).toBe(
        '100',
      );
    });

    it('handleSave does not call store.saveAll when dirty values fail validation', async () => {
      expect.assertions(2);
      mockStore.entries.set([ENTRY_A]);
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      comp['updateAmountField']('lvl-1', AmountField.ClientBillable, {
        target: { value: '' },
      } as unknown as Event);
      mockActions.saveCounter.set(1);
      fixture.detectChanges();
      await Promise.resolve();
      expect(mockStore.saveAll).not.toHaveBeenCalled();
      expect(comp['getFieldError']('lvl-1', AmountField.ClientBillable)).toBe(
        'This field is required',
      );
    });
  });
});

describe('BonusConfigurationPageComponent - real template', () => {
  const GHANA_ENTRY: BonusConfigEntry = {
    id: 'lvl-ghana',
    name: 'Junior Associate',
    country: 'GHANA',
    clientBillableAmt: 100,
    clientNonBillableAmt: 50,
    internalApprovedAmt: 75,
    bonusEligible: true,
  };
  const RWANDA_ENTRY: BonusConfigEntry = {
    id: 'lvl-rwanda',
    name: SeniorityLevel.Expert,
    country: 'RWANDA',
    clientBillableAmt: 200,
    clientNonBillableAmt: null,
    internalApprovedAmt: 150,
    bonusEligible: false,
  };

  let mockStore: {
    entries: ReturnType<typeof signal<BonusConfigEntry[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
    saveAll: ReturnType<typeof vi.fn>;
    setBonusEligible: ReturnType<typeof vi.fn>;
  };
  let mockActions: {
    saving: ReturnType<typeof signal<boolean>>;
    hasChanges: ReturnType<typeof signal<boolean>>;
    saveCounter: ReturnType<typeof signal<number>>;
    cancelCounter: ReturnType<typeof signal<number>>;
    editing: ReturnType<typeof signal<boolean>>;
  };

  function setup(role: string | null = 'ADMIN'): ComponentFixture<BonusConfigurationPageComponent> {
    TestBed.configureTestingModule({
      imports: [BonusConfigurationPageComponent],
      providers: [
        { provide: BonusConfigurationActionsService, useValue: mockActions },
        { provide: UserService, useValue: { role: signal(role) } },
        { provide: ActivatedRoute, useValue: {} },
      ],
    });
    TestBed.overrideComponent(BonusConfigurationPageComponent, {
      set: { providers: [{ provide: BonusConfigurationStore, useValue: mockStore }] },
    });
    return TestBed.createComponent(BonusConfigurationPageComponent);
  }

  beforeEach(() => {
    mockStore = {
      entries: signal<BonusConfigEntry[]>([]),
      loading: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
      saveAll: vi.fn().mockResolvedValue(undefined),
      setBonusEligible: vi.fn().mockResolvedValue(undefined),
    };
    mockActions = {
      saving: signal(false),
      hasChanges: signal(false),
      saveCounter: signal(0),
      cancelCounter: signal(0),
      editing: signal(false),
    };
  });

  afterEach(() => vi.clearAllMocks());

  it('shows the toolbar and country tables immediately, overlaying a spinner while loading', () => {
    mockStore.loading.set(true);
    const fixture = setup();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('auts-spinner')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('auts-dropdown-filter')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('auts-table')).toBeTruthy();
  });

  it('renders the known-country tables (Ghana, Rwanda) even when there are no entries yet', () => {
    const fixture = setup();
    fixture.detectChanges();

    const tables = fixture.nativeElement.querySelectorAll('auts-table');
    expect(tables.length).toBe(2);
    expect(fixture.nativeElement.textContent).toContain('GHANA');
    expect(fixture.nativeElement.textContent).toContain('RWANDA');
    expect(fixture.nativeElement.querySelector('auts-spinner')).toBeNull();
  });

  it('renders the country filter and a table per country when entries exist', () => {
    mockStore.entries.set([GHANA_ENTRY, RWANDA_ENTRY]);
    const fixture = setup();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('auts-dropdown-filter')).toBeTruthy();
    const tables = fixture.nativeElement.querySelectorAll('auts-table');
    expect(tables.length).toBe(2);
    expect(fixture.nativeElement.querySelector('auts-empty-state')).toBeNull();
  });

  it('renders read-only values by default for admins, before entering edit mode', () => {
    mockStore.entries.set([GHANA_ENTRY]);
    const fixture = setup('ADMIN');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('Editing bonus amounts');
    expect(fixture.nativeElement.querySelector('input[type="number"]')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('100');
  });

  it('shows an "Edit Amounts" button for admins when not editing', () => {
    mockStore.entries.set([GHANA_ENTRY]);
    const fixture = setup('ADMIN');
    fixture.detectChanges();

    const button = Array.from(fixture.nativeElement.querySelectorAll('auts-button')).find((el) =>
      (el as HTMLElement).textContent?.includes('Edit Amounts'),
    );
    expect(button).toBeTruthy();
  });

  it('hides the "Edit Amounts" button for non-admin roles', () => {
    mockStore.entries.set([GHANA_ENTRY]);
    const fixture = setup('DELIVERY_COACH');
    fixture.detectChanges();

    const button = Array.from(fixture.nativeElement.querySelectorAll('auts-button')).find((el) =>
      (el as HTMLElement).textContent?.includes('Edit Amounts'),
    );
    expect(button).toBeUndefined();
  });

  it('clicking "Edit Amounts" shows the editing warning banner and hides the button itself', () => {
    mockStore.entries.set([GHANA_ENTRY]);
    const fixture = setup('ADMIN');
    fixture.detectChanges();

    fixture.componentInstance['startEditing']();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Editing bonus amounts');
    const button = Array.from(fixture.nativeElement.querySelectorAll('auts-button')).find((el) =>
      (el as HTMLElement).textContent?.includes('Edit Amounts'),
    );
    expect(button).toBeUndefined();
  });

  it('hides the editing warning banner and renders read-only values for non-admin roles', () => {
    mockStore.entries.set([GHANA_ENTRY]);
    const fixture = setup('DELIVERY_COACH');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('Editing bonus amounts');
    expect(fixture.nativeElement.querySelector('input[type="number"]')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('100');
  });

  it('renders editable inputs with currency codes for admins once editing starts', () => {
    mockStore.entries.set([GHANA_ENTRY]);
    const fixture = setup('ADMIN');
    fixture.detectChanges();
    fixture.componentInstance['startEditing']();
    fixture.detectChanges();

    const inputs = fixture.nativeElement.querySelectorAll('input[type="number"]');

    expect(inputs.length).toBe(3);
    expect(fixture.nativeElement.textContent).toContain('GHS');
  });

  it('keeps the non-billable cell editable for Expert/Principal seniority levels', () => {
    mockStore.entries.set([RWANDA_ENTRY]);
    const fixture = setup('ADMIN');
    fixture.detectChanges();
    fixture.componentInstance['startEditing']();
    fixture.detectChanges();

    const inputs = fixture.nativeElement.querySelectorAll('input[type="number"]');
    expect(inputs.length).toBe(3);
  });

  it('updates the billable amount via user input and reflects the new value', () => {
    mockStore.entries.set([GHANA_ENTRY]);
    const fixture = setup('ADMIN');
    fixture.detectChanges();
    fixture.componentInstance['startEditing']();
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input[type="number"]') as HTMLInputElement;
    input.value = '250';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(fixture.componentInstance['getFormValue']('lvl-ghana', AmountField.ClientBillable)).toBe(
      '250',
    );
    expect(input.value).toBe('250');
  });

  it('shows a validation error message under the input after an invalid entry', () => {
    mockStore.entries.set([GHANA_ENTRY]);
    const fixture = setup('ADMIN');
    fixture.detectChanges();
    fixture.componentInstance['startEditing']();
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input[type="number"]') as HTMLInputElement;
    input.value = '-5';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Amount cannot be negative');
  });

  it('exits edit mode after a successful save', async () => {
    mockStore.entries.set([GHANA_ENTRY]);
    const fixture = setup('ADMIN');
    fixture.detectChanges();
    const comp = fixture.componentInstance;
    comp['startEditing']();
    fixture.detectChanges();
    comp['updateAmountField']('lvl-ghana', AmountField.ClientBillable, {
      target: { value: '250' },
    } as unknown as Event);
    mockActions.saveCounter.set(1);
    fixture.detectChanges();
    await Promise.resolve();

    expect(mockActions.editing()).toBe(false);
  });

  it('exits edit mode when cancelled', () => {
    mockStore.entries.set([GHANA_ENTRY]);
    const fixture = setup('ADMIN');
    fixture.detectChanges();
    fixture.componentInstance['startEditing']();
    fixture.detectChanges();

    mockActions.cancelCounter.set(1);
    fixture.detectChanges();

    expect(mockActions.editing()).toBe(false);
  });

  it('filters tables down to the selected country', () => {
    mockStore.entries.set([GHANA_ENTRY, RWANDA_ENTRY]);
    const fixture = setup('ADMIN');
    fixture.detectChanges();

    fixture.componentInstance['selectedCountry'].set('GHANA');
    fixture.detectChanges();

    const tables = fixture.nativeElement.querySelectorAll('auts-table');
    expect(tables.length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('GHANA');
    expect(fixture.nativeElement.textContent).not.toContain('RWANDA-');
  });

  it('shows a switch per position with its current eligibility for admins', () => {
    mockStore.entries.set([GHANA_ENTRY, RWANDA_ENTRY]);
    const fixture = setup('ADMIN');
    fixture.detectChanges();

    const switches = fixture.nativeElement.querySelectorAll('button[role="switch"]');
    expect(switches.length).toBe(2);
    expect(switches[0].getAttribute('aria-checked')).toBe('true');
    expect(switches[1].getAttribute('aria-checked')).toBe('false');
  });

  it('asks the store to flip eligibility when the switch is clicked', () => {
    mockStore.entries.set([GHANA_ENTRY]);
    const fixture = setup('ADMIN');
    fixture.detectChanges();

    fixture.nativeElement.querySelector('button[role="switch"]').click();

    expect(mockStore.setBonusEligible).toHaveBeenCalledWith('lvl-ghana', false);
  });

  it('shows Yes or No instead of a switch for read-only roles', () => {
    mockStore.entries.set([GHANA_ENTRY, RWANDA_ENTRY]);
    const fixture = setup('DELIVERY_COACH');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('button[role="switch"]')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Yes');
    expect(fixture.nativeElement.textContent).toContain('No');
  });

  it('groups entries with no country under UNKNOWN', () => {
    mockStore.entries.set([ENTRY_A]);
    const fixture = setup('ADMIN');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('UNKNOWN');
  });
});
