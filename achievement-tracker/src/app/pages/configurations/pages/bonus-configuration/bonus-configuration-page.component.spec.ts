import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { vi } from 'vitest';
import { BonusConfigurationPageComponent } from './bonus-configuration-page.component';
import { BonusConfigurationStore } from '@store/bonus-configuration.store';
import { BonusConfigurationActionsService } from '@core/services/bonus-configuration/bonus-configuration-actions.service';
import { UserService } from '@core/services/user/user.service';
import { AmountField } from '@core/enums/amount-field.enum';
import type { BonusConfigEntry } from '@core/types/bonus-configuration.types';

const ENTRY_A: BonusConfigEntry = {
  id: 'lvl-1',
  name: 'Junior',
  country: null,
  clientBillableAmt: 100,
  clientNonBillableAmt: 50,
  internalApprovedAmt: 75,
};

describe('BonusConfigurationPageComponent', () => {
  let mockStore: {
    entries: ReturnType<typeof signal<BonusConfigEntry[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
    saveAll: ReturnType<typeof vi.fn>;
  };
  let mockActions: {
    saving: ReturnType<typeof signal<boolean>>;
    hasChanges: ReturnType<typeof signal<boolean>>;
    saveCounter: ReturnType<typeof signal<number>>;
    cancelCounter: ReturnType<typeof signal<number>>;
  };

  beforeEach(() => {
    mockStore = {
      entries: signal<BonusConfigEntry[]>([]),
      loading: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
      saveAll: vi.fn().mockResolvedValue(undefined),
    };
    mockActions = {
      saving: signal(false),
      hasChanges: signal(false),
      saveCounter: signal(0),
      cancelCounter: signal(0),
    };

    TestBed.configureTestingModule({
      imports: [BonusConfigurationPageComponent],
      providers: [
        { provide: BonusConfigurationActionsService, useValue: mockActions },
        { provide: UserService, useValue: { role: signal('ADMIN') } },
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

  it('calls store.load() on ngOnInit', () => {
    const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
    fixture.componentInstance.ngOnInit();
    expect(mockStore.load).toHaveBeenCalled();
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
      comp['onNextPage'](); // totalPages = 1 with no entries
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
      mockStore.entries.set([ENTRY_A]);
      const fixture = TestBed.createComponent(BonusConfigurationPageComponent);
      fixture.detectChanges();
      mockActions.saveCounter.set(1);
      fixture.detectChanges();
      await Promise.resolve();
      expect(mockStore.saveAll).not.toHaveBeenCalled();
    });

    it('handleSave does not call store.saveAll when dirty values fail validation', async () => {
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
    });
  });
});
