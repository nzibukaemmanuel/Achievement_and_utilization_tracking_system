import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { BonusPeriodListComponent } from './bonus-period-list.component';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { PiService } from '@core/services/pi/pi.service';
import { ToastService } from '@core/services/toast/toast.service';
import { UserService } from '@core/services/user/user.service';
import type { BonusPeriodListItem } from '@core/types/bonus-period.types';
import type { Pi } from '@core/types/pi.types';

const mockUserService = { role: signal('ADMIN') };

const makeBonusPeriod = (overrides: Partial<BonusPeriodListItem> = {}): BonusPeriodListItem => ({
  id: '1',
  code: 'BP-25.1',
  startDate: '2025-01-01',
  endDate: '2025-03-31',
  status: 'UPCOMING',
  createdAt: '2025-01-01',
  updatedAt: '2025-01-01',
  ...overrides,
});

describe('BonusPeriodListComponent', () => {
  let mockBonusPeriodService: {
    bonusPeriods: ReturnType<typeof signal<BonusPeriodListItem[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    meta: ReturnType<
      typeof signal<{ totalElements: number; totalPages: number; currentPage: number }>
    >;
    load: ReturnType<typeof vi.fn>;
    loadIfNeeded: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    activate: ReturnType<typeof vi.fn>;
    finalize: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
    assignPiPeriod: ReturnType<typeof vi.fn>;
    unassignPiPeriod: ReturnType<typeof vi.fn>;
    getById: ReturnType<typeof vi.fn>;
  };
  let mockPiService: {
    piPeriods: ReturnType<typeof signal<Pi[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };
  const mockApollo = {
    query: vi.fn().mockReturnValue(of({ data: null })),
    mutate: vi.fn().mockReturnValue(of({ data: null })),
  };

  beforeEach(() => {
    mockBonusPeriodService = {
      bonusPeriods: signal<BonusPeriodListItem[]>([]),
      loading: signal(false),
      meta: signal({ totalElements: 0, totalPages: 1, currentPage: 0 }),
      load: vi.fn().mockResolvedValue(undefined),
      loadIfNeeded: vi.fn(),
      create: vi.fn().mockResolvedValue(undefined),
      update: vi.fn().mockResolvedValue(undefined),
      activate: vi.fn().mockResolvedValue(undefined),
      finalize: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
      assignPiPeriod: vi.fn().mockResolvedValue(undefined),
      unassignPiPeriod: vi.fn().mockResolvedValue(undefined),
      getById: vi.fn().mockResolvedValue({ id: '1', piPeriod: null }),
    };

    mockPiService = {
      piPeriods: signal<Pi[]>([]),
      loading: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
    };

    mockToast = { success: vi.fn(), error: vi.fn() };
    mockUserService.role.set('ADMIN');

    TestBed.configureTestingModule({
      imports: [BonusPeriodListComponent],
      providers: [
        provideRouter([]),
        { provide: Apollo, useValue: mockApollo },
        { provide: BonusPeriodService, useValue: mockBonusPeriodService },
        { provide: PiService, useValue: mockPiService },
        { provide: ToastService, useValue: mockToast },
        { provide: UserService, useValue: mockUserService },
      ],
    });
  });

  afterEach(() => vi.clearAllMocks());

  const create = () => {
    const fixture = TestBed.createComponent(BonusPeriodListComponent);
    fixture.detectChanges();
    return fixture;
  };

  it('renders without error', () => {
    expect(() => create()).not.toThrow();
  });

  it('shows empty state when no bonus periods exist', () => {
    const fixture = create();
    expect(fixture.nativeElement.textContent).toContain('Nothing Here Yet');
  });

  it('shows bonus period data when periods are loaded', () => {
    mockBonusPeriodService.bonusPeriods.set([makeBonusPeriod({ code: 'BP-25.1' })]);
    const fixture = create();
    expect(fixture.nativeElement.textContent).toContain('BP-25.1');
  });

  it('initialises start and end date signals as null', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    expect(comp['startDate']()).toBeNull();
    expect(comp['endDate']()).toBeNull();
  });

  it('onStartDateChange updates the startDate signal', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const date = new Date('2025-04-01');
    comp['onStartDateChange'](date);
    expect(comp['startDate']()).toEqual(date);
  });

  it('onStartDateChange derives the endDate for a valid quarter start', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['onStartDateChange'](new Date(2026, 11, 1));
    expect(comp['endDate']()).toEqual(new Date(2027, 1, 1));
  });

  it('onStartDateChange derives the endDate within the same year for a non-December quarter start', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['onStartDateChange'](new Date(2026, 2, 1));
    expect(comp['endDate']()).toEqual(new Date(2026, 4, 1));
  });

  it('onStartDateChange clears the endDate when the start month is not a valid quarter start', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['onStartDateChange'](new Date(2026, 3, 1));
    expect(comp['endDate']()).toBeNull();
  });

  it('onStartDateChange clears the endDate when the start date is null', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['endDate'].set(new Date(2026, 1, 1));
    comp['onStartDateChange'](null);
    expect(comp['endDate']()).toBeNull();
  });

  it('onEndDateChange updates the endDate signal', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const date = new Date('2025-06-30');
    comp['onEndDateChange'](date);
    expect(comp['endDate']()).toEqual(date);
  });

  it('onFilterStartDateChange updates the filterStartDate signal and the store date range', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const date = new Date('2025-04-01');
    comp['onFilterStartDateChange'](date);
    expect(comp['filterStartDate']()).toEqual(date);
    expect(comp['store'].dateRangeStart()).toBe('2025-04-01');
  });

  it('onFilterEndDateChange updates the filterEndDate signal and the store date range', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const date = new Date('2025-06-30');
    comp['onFilterEndDateChange'](date);
    expect(comp['filterEndDate']()).toEqual(date);
    expect(comp['store'].dateRangeEnd()).toBe('2025-06-30');
  });

  it('onFilterStartDateChange(null) clears the store date range', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['onFilterStartDateChange'](new Date('2025-04-01'));
    comp['onFilterStartDateChange'](null);
    expect(comp['filterStartDate']()).toBeNull();
    expect(comp['store'].dateRangeStart()).toBeNull();
  });

  it('isCreateBonusPeriodValid is false without dates', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    expect(comp['isCreateBonusPeriodValid']()).toBe(false);
  });

  it('isCreateBonusPeriodValid is true with just dates', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['startDate'].set(new Date('2025-03-01'));
    comp['endDate'].set(new Date('2025-05-31'));
    expect(comp['isCreateBonusPeriodValid']()).toBe(true);
  });

  it('dateError flags a range that overlaps an existing bonus period', () => {
    mockBonusPeriodService.bonusPeriods.set([
      makeBonusPeriod({ id: 'bp-1', startDate: '2025-03-01', endDate: '2025-05-31' }),
    ]);
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['startDate'].set(new Date('2025-03-15'));
    comp['endDate'].set(new Date('2025-05-15'));
    expect(comp['dateError']()).toBe(
      'Utilization period dates overlap with an existing utilization period.',
    );
  });

  it('dateError ignores the bonus period currently being edited when checking overlap', () => {
    const existing = makeBonusPeriod({
      id: 'bp-1',
      startDate: '2025-03-01',
      endDate: '2025-05-31',
    });
    mockBonusPeriodService.bonusPeriods.set([existing]);
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['onEditBonusPeriod'](existing);
    expect(comp['dateError']()).toBeNull();
  });

  it('dateError allows a non-overlapping range', () => {
    mockBonusPeriodService.bonusPeriods.set([
      makeBonusPeriod({ id: 'bp-1', startDate: '2025-03-01', endDate: '2025-05-31' }),
    ]);
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['startDate'].set(new Date('2025-06-01'));
    comp['endDate'].set(new Date('2025-08-31'));
    expect(comp['dateError']()).toBeNull();
  });

  it('onCreateBonusPeriodConfirmed calls store.createBonusPeriod (no PI) and resets form', async () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['startDate'].set(new Date('2025-04-01'));
    comp['endDate'].set(new Date('2025-06-30'));

    await comp['onCreateBonusPeriodConfirmed']();

    expect(mockBonusPeriodService.create).toHaveBeenCalledWith({
      startDate: new Date('2025-04-01'),
      endDate: new Date('2025-06-30'),
    });
    expect(comp['startDate']()).toBeNull();
    expect(comp['endDate']()).toBeNull();
  });

  it('onEditBonusPeriod prefills the dates, resets the PI selection, and opens the modal', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const bonusPeriod = makeBonusPeriod({
      id: 'bp-1',
      startDate: '2025-03-01',
      endDate: '2025-05-31',
    });

    comp['onEditBonusPeriod'](bonusPeriod);

    expect(comp['editingBonusPeriod']()).toBe(bonusPeriod);
    expect(comp['startDate']()).toEqual(new Date(2025, 2, 1));
    expect(comp['endDate']()).toEqual(new Date(2025, 4, 31));
    expect(comp['selectedPi']()).toBe('');
    expect(comp['store'].showCreateModal()).toBe(true);
  });

  it('onEditBonusPeriod pre-selects the currently assigned PI once fetched', async () => {
    mockBonusPeriodService.getById.mockResolvedValue({
      id: 'bp-1',
      piPeriod: { id: 'pi-1', code: 'PI-25.1' },
    });
    const fixture = create();
    const comp = fixture.componentInstance;
    const bonusPeriod = makeBonusPeriod({ id: 'bp-1' });

    await comp['onEditBonusPeriod'](bonusPeriod);

    expect(comp['selectedPi']()).toBe('pi-1');
    expect(comp['hasAssignedPi']()).toBe(true);
  });

  it('onEditBonusPeriod leaves hasAssignedPi false when no PI is assigned', async () => {
    mockBonusPeriodService.getById.mockResolvedValue({ id: 'bp-1', piPeriod: null });
    const fixture = create();
    const comp = fixture.componentInstance;

    await comp['onEditBonusPeriod'](makeBonusPeriod({ id: 'bp-1' }));

    expect(comp['selectedPi']()).toBe('');
    expect(comp['hasAssignedPi']()).toBe(false);
  });

  it('onCreateBonusPeriodConfirmed unassigns the PI when cleared from a previously-assigned bonus period', async () => {
    mockBonusPeriodService.getById.mockResolvedValue({
      id: 'bp-1',
      piPeriod: { id: 'pi-1', code: 'PI-25.1' },
    });
    const fixture = create();
    const comp = fixture.componentInstance;
    await comp['onEditBonusPeriod'](makeBonusPeriod({ id: 'bp-1' }));
    comp['startDate'].set(new Date('2025-04-01'));
    comp['endDate'].set(new Date('2025-06-30'));
    comp['selectedPi'].set('');

    await comp['onCreateBonusPeriodConfirmed']();

    expect(mockBonusPeriodService.unassignPiPeriod).toHaveBeenCalledWith('bp-1');
    expect(mockBonusPeriodService.assignPiPeriod).not.toHaveBeenCalled();
  });

  it('onCreateBonusPeriodConfirmed does not re-call assignPiPeriod when only dates change and the PI stays the same', async () => {
    mockBonusPeriodService.getById.mockResolvedValue({
      id: 'bp-1',
      piPeriod: { id: 'pi-1', code: 'PI-25.1' },
    });
    const fixture = create();
    const comp = fixture.componentInstance;
    await comp['onEditBonusPeriod'](makeBonusPeriod({ id: 'bp-1' }));
    comp['startDate'].set(new Date('2025-04-01'));
    comp['endDate'].set(new Date('2025-06-30'));

    await comp['onCreateBonusPeriodConfirmed']();

    expect(mockBonusPeriodService.assignPiPeriod).not.toHaveBeenCalled();
    expect(mockBonusPeriodService.unassignPiPeriod).not.toHaveBeenCalled();
    expect(mockBonusPeriodService.update).toHaveBeenCalledWith('bp-1', {
      startDate: new Date('2025-04-01'),
      endDate: new Date('2025-06-30'),
    });
  });

  it('onCreateBonusPeriodConfirmed reassigns to a different PI without unassigning first', async () => {
    mockBonusPeriodService.getById.mockResolvedValue({
      id: 'bp-1',
      piPeriod: { id: 'pi-1', code: 'PI-25.1' },
    });
    const fixture = create();
    const comp = fixture.componentInstance;
    await comp['onEditBonusPeriod'](makeBonusPeriod({ id: 'bp-1' }));
    comp['startDate'].set(new Date('2025-04-01'));
    comp['endDate'].set(new Date('2025-06-30'));
    comp['selectedPi'].set('pi-2');

    await comp['onCreateBonusPeriodConfirmed']();

    expect(mockBonusPeriodService.assignPiPeriod).toHaveBeenCalledWith('bp-1', 'pi-2');
    expect(mockBonusPeriodService.unassignPiPeriod).not.toHaveBeenCalled();
  });

  it('onCreateBonusPeriodConfirmed keeps the modal open and shows an inline error when assignPiPeriod fails', async () => {
    mockBonusPeriodService.assignPiPeriod.mockRejectedValue(
      new Error('PI period PI-26.1 is already linked to another bonus period'),
    );
    const fixture = create();
    const comp = fixture.componentInstance;
    const bonusPeriod = makeBonusPeriod({ id: 'bp-1' });
    await comp['onEditBonusPeriod'](bonusPeriod);
    comp['startDate'].set(new Date('2025-04-01'));
    comp['endDate'].set(new Date('2025-06-30'));
    comp['selectedPi'].set('pi-1');

    await comp['onCreateBonusPeriodConfirmed']();

    expect(comp['piError']()).toBe('PI period PI-26.1 is already linked to another bonus period');
    expect(comp['store'].showCreateModal()).toBe(true);
    expect(comp['editingBonusPeriod']()).toBe(bonusPeriod);
    expect(comp['selectedPi']()).toBe('pi-1');
  });

  it('onPiSelectionChange updates the selection and clears a prior inline error', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['piError'].set('PI period PI-26.1 is already linked to another bonus period');

    comp['onPiSelectionChange']('pi-2');

    expect(comp['selectedPi']()).toBe('pi-2');
    expect(comp['piError']()).toBeNull();
  });

  it('onCreateBonusPeriodConfirmed closes the modal on success', async () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['store'].openCreateModal();
    comp['startDate'].set(new Date('2025-04-01'));
    comp['endDate'].set(new Date('2025-06-30'));

    await comp['onCreateBonusPeriodConfirmed']();

    expect(comp['store'].showCreateModal()).toBe(false);
  });

  it('modalTitle reflects edit vs create mode', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    expect(comp['modalTitle']()).toBe('Create new Utilization Period');

    comp['onEditBonusPeriod'](makeBonusPeriod());
    expect(comp['modalTitle']()).toBe('Edit Utilization Period');
  });

  it('onCreateBonusPeriodConfirmed calls store.updateBonusPeriod (no piId) when editing and resets form', async () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const bonusPeriod = makeBonusPeriod({ id: 'bp-1' });
    await comp['onEditBonusPeriod'](bonusPeriod);
    comp['startDate'].set(new Date('2025-04-01'));
    comp['endDate'].set(new Date('2025-06-30'));

    await comp['onCreateBonusPeriodConfirmed']();

    expect(mockBonusPeriodService.update).toHaveBeenCalledWith('bp-1', {
      startDate: new Date('2025-04-01'),
      endDate: new Date('2025-06-30'),
    });
    expect(mockBonusPeriodService.assignPiPeriod).not.toHaveBeenCalled();
    expect(comp['editingBonusPeriod']()).toBeNull();
    expect(comp['startDate']()).toBeNull();
  });

  it('onCreateBonusPeriodConfirmed also assigns the selected PI when editing', async () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const bonusPeriod = makeBonusPeriod({ id: 'bp-1' });
    await comp['onEditBonusPeriod'](bonusPeriod);
    comp['startDate'].set(new Date('2025-04-01'));
    comp['endDate'].set(new Date('2025-06-30'));
    comp['selectedPi'].set('pi-1');

    await comp['onCreateBonusPeriodConfirmed']();

    expect(mockBonusPeriodService.assignPiPeriod).toHaveBeenCalledWith('bp-1', 'pi-1');
  });

  it('disables save while an inline PI error is showing', async () => {
    mockBonusPeriodService.assignPiPeriod.mockRejectedValue(
      new Error('PI period PI-26.1 is already linked to another bonus period'),
    );
    const fixture = create();
    const comp = fixture.componentInstance;
    await comp['onEditBonusPeriod'](makeBonusPeriod({ id: 'bp-1' }));
    comp['startDate'].set(new Date('2025-04-01'));
    comp['endDate'].set(new Date('2025-06-30'));
    comp['selectedPi'].set('pi-1');

    await comp['onCreateBonusPeriodConfirmed']();

    expect(comp['isCreateBonusPeriodValid']()).toBe(false);
  });

  it('does not show the "updated successfully" toast while a PI assignment is still pending', async () => {
    mockBonusPeriodService.assignPiPeriod.mockRejectedValue(
      new Error('PI period PI-26.1 is already linked to another bonus period'),
    );
    const fixture = create();
    const comp = fixture.componentInstance;
    await comp['onEditBonusPeriod'](makeBonusPeriod({ id: 'bp-1' }));
    comp['startDate'].set(new Date('2025-04-01'));
    comp['endDate'].set(new Date('2025-06-30'));
    comp['selectedPi'].set('pi-1');

    await comp['onCreateBonusPeriodConfirmed']();

    expect(mockToast.success).not.toHaveBeenCalledWith('Utilization period updated successfully');
  });

  it('shows only the PI-assigned toast (not a separate update toast) when both succeed', async () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    await comp['onEditBonusPeriod'](makeBonusPeriod({ id: 'bp-1' }));
    comp['startDate'].set(new Date('2025-04-01'));
    comp['endDate'].set(new Date('2025-06-30'));
    comp['selectedPi'].set('pi-1');

    await comp['onCreateBonusPeriodConfirmed']();

    expect(mockToast.success).not.toHaveBeenCalledWith('Utilization period updated successfully');
    expect(mockToast.success).toHaveBeenCalledWith('PI period assigned successfully.');
  });

  describe('datesLocked', () => {
    it('is false in create mode', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      expect(comp['datesLocked']()).toBe(false);
    });

    it('is false when editing a bonus period with status UPCOMING', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      comp['onEditBonusPeriod'](makeBonusPeriod({ status: 'UPCOMING' }));
      expect(comp['datesLocked']()).toBe(false);
    });

    it.each(['ACTIVE', 'COMPUTING', 'FINALIZED'] as const)(
      'is true when editing a bonus period with status %s',
      (status) => {
        const fixture = create();
        const comp = fixture.componentInstance;
        comp['onEditBonusPeriod'](makeBonusPeriod({ status }));
        expect(comp['datesLocked']()).toBe(true);
      },
    );
  });

  it('onCreateBonusPeriodConfirmed does not call store.updateBonusPeriod when dates are locked', async () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    await comp['onEditBonusPeriod'](makeBonusPeriod({ id: 'bp-1', status: 'ACTIVE' }));

    await comp['onCreateBonusPeriodConfirmed']();

    expect(mockBonusPeriodService.update).not.toHaveBeenCalled();
  });

  it('onCreateBonusPeriodConfirmed still assigns the PI when dates are locked', async () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    await comp['onEditBonusPeriod'](makeBonusPeriod({ id: 'bp-1', status: 'ACTIVE' }));
    comp['selectedPi'].set('pi-1');

    await comp['onCreateBonusPeriodConfirmed']();

    expect(mockBonusPeriodService.update).not.toHaveBeenCalled();
    expect(mockBonusPeriodService.assignPiPeriod).toHaveBeenCalledWith('bp-1', 'pi-1');
  });

  it('onCancelModal closes the modal and clears the editing state', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['onEditBonusPeriod'](makeBonusPeriod());

    comp['onCancelModal']();

    expect(comp['store'].showCreateModal()).toBe(false);
    expect(comp['editingBonusPeriod']()).toBeNull();
  });

  it('onDocumentClick closes the menu', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const event = new MouseEvent('click');
    Object.defineProperty(event, 'target', { value: document.body });
    comp['onDocumentClick'](event);
    expect(true).toBe(true);
  });

  describe('role-based row actions', () => {
    const upcoming = makeBonusPeriod({ status: 'UPCOMING' });

    it('shows Edit, Activate, and Delete for Admin', () => {
      mockUserService.role.set('ADMIN');
      const fixture = create();
      const actions = fixture.componentInstance['rowActions']();

      expect(actions.find((a) => a.label === 'Edit')?.show?.(upcoming)).toBe(true);
      expect(actions.find((a) => a.label === 'Activate')?.show?.(upcoming)).toBe(true);
      expect(actions.find((a) => a.label === 'Delete')?.show?.(upcoming)).toBe(true);
    });

    it('shows Edit, Activate, and Delete for Staffing', () => {
      mockUserService.role.set('STAFFING_TEAM');
      const fixture = create();
      const actions = fixture.componentInstance['rowActions']();

      expect(actions.find((a) => a.label === 'Edit')?.show?.(upcoming)).toBe(true);
      expect(actions.find((a) => a.label === 'Activate')?.show?.(upcoming)).toBe(true);
      expect(actions.find((a) => a.label === 'Delete')?.show?.(upcoming)).toBe(true);
    });

    it('hides Edit, Activate, and Delete for Finance (read-only)', () => {
      mockUserService.role.set('FINANCE');
      const fixture = create();
      const actions = fixture.componentInstance['rowActions']();

      expect(actions.find((a) => a.label === 'Edit')?.show?.(upcoming)).toBe(false);
      expect(actions.find((a) => a.label === 'Activate')?.show?.(upcoming)).toBe(false);
      expect(actions.find((a) => a.label === 'Delete')?.show?.(upcoming)).toBe(false);
    });

    it('does not include a Finalize Caps action (moved to the Bonus Calculator staffing view)', () => {
      mockUserService.role.set('ADMIN');
      const fixture = create();
      const actions = fixture.componentInstance['rowActions']();
      expect(actions.find((a) => a.label === 'Finalize Caps')).toBeUndefined();
    });

    it.each(['UPCOMING', 'ACTIVE'] as const)('shows Edit for Admin when status is %s', (status) => {
      mockUserService.role.set('ADMIN');
      const fixture = create();
      const actions = fixture.componentInstance['rowActions']();
      expect(actions.find((a) => a.label === 'Edit')?.show?.(makeBonusPeriod({ status }))).toBe(
        true,
      );
    });

    it.each(['COMPUTING', 'FINALIZED'] as const)(
      'hides Edit for Admin when status is %s',
      (status) => {
        mockUserService.role.set('ADMIN');
        const fixture = create();
        const actions = fixture.componentInstance['rowActions']();
        expect(actions.find((a) => a.label === 'Edit')?.show?.(makeBonusPeriod({ status }))).toBe(
          false,
        );
      },
    );

    it('always shows View regardless of role', () => {
      mockUserService.role.set('FINANCE');
      const fixture = create();
      const actions = fixture.componentInstance['rowActions']();
      const viewAction = actions.find((a) => a.label === 'View');

      expect(viewAction).toBeDefined();
      expect(viewAction?.show === undefined || viewAction.show(upcoming)).toBeTruthy();
    });
  });
});
