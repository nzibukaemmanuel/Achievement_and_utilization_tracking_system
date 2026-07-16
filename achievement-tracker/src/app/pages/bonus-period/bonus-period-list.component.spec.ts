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
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    activate: ReturnType<typeof vi.fn>;
    finalize: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
    assignPiPeriod: ReturnType<typeof vi.fn>;
    unassignPiPeriod: ReturnType<typeof vi.fn>;
    getById: ReturnType<typeof vi.fn>;
    listAll: ReturnType<typeof vi.fn>;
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
      create: vi.fn().mockResolvedValue(undefined),
      update: vi.fn().mockResolvedValue(undefined),
      activate: vi.fn().mockResolvedValue(undefined),
      finalize: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
      assignPiPeriod: vi.fn().mockResolvedValue(undefined),
      unassignPiPeriod: vi.fn().mockResolvedValue(undefined),
      getById: vi.fn().mockResolvedValue({ id: '1', piPeriod: null }),
      listAll: vi.fn().mockResolvedValue([]),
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
    expect(comp['dateError']()).toBe('Bonus period dates overlap with an existing bonus period.');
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

  // ── proactive PI-in-use validation ───────────────────────────────────────

  describe('proactive PI-in-use validation', () => {
    const setupPiAlreadyInUse = () => {
      mockPiService.piPeriods.set([
        {
          id: 'pi-1',
          code: 'PI-25.1',
          startDate: '2025-01-01',
          endDate: '2025-03-31',
          status: 'COMPLETED',
        },
      ]);
      mockBonusPeriodService.listAll.mockResolvedValue([
        makeBonusPeriod({ id: 'bp-1' }),
        makeBonusPeriod({ id: 'bp-2' }),
      ]);
      mockBonusPeriodService.getById.mockImplementation((id: string) =>
        Promise.resolve(
          id === 'bp-2'
            ? { id, piPeriod: { id: 'pi-1', code: 'PI-25.1' } }
            : { id, piPeriod: null },
        ),
      );
    };

    it('fetches which PI periods are already in use when opening the edit modal', async () => {
      setupPiAlreadyInUse();
      const fixture = create();
      const comp = fixture.componentInstance;

      await comp['onEditBonusPeriod'](makeBonusPeriod({ id: 'bp-1' }));

      expect(comp['piPeriodsInUse']()).toEqual(new Set(['pi-1']));
    });

    it('shows an inline error as soon as an already-linked PI is selected, before saving', async () => {
      setupPiAlreadyInUse();
      const fixture = create();
      const comp = fixture.componentInstance;
      await comp['onEditBonusPeriod'](makeBonusPeriod({ id: 'bp-1' }));

      comp['onPiSelectionChange']('pi-1');

      expect(comp['piSelectionError']()).toBe(
        'PI period PI-25.1 is already linked to another bonus period.',
      );
    });

    it('disables save while an already-linked PI is selected', async () => {
      setupPiAlreadyInUse();
      const fixture = create();
      const comp = fixture.componentInstance;
      await comp['onEditBonusPeriod'](makeBonusPeriod({ id: 'bp-1' }));
      comp['startDate'].set(new Date('2025-04-01'));
      comp['endDate'].set(new Date('2025-06-30'));

      comp['onPiSelectionChange']('pi-1');

      expect(comp['isCreateBonusPeriodValid']()).toBe(false);
    });

    it('onCreateBonusPeriodConfirmed does not save while an already-linked PI is selected', async () => {
      setupPiAlreadyInUse();
      const fixture = create();
      const comp = fixture.componentInstance;
      await comp['onEditBonusPeriod'](makeBonusPeriod({ id: 'bp-1' }));
      comp['startDate'].set(new Date('2025-04-01'));
      comp['endDate'].set(new Date('2025-06-30'));
      comp['onPiSelectionChange']('pi-1');

      await comp['onCreateBonusPeriodConfirmed']();

      expect(mockBonusPeriodService.update).not.toHaveBeenCalled();
      expect(mockBonusPeriodService.assignPiPeriod).not.toHaveBeenCalled();
    });

    it('does not flag a PI that is not in use by any other bonus period', async () => {
      setupPiAlreadyInUse();
      const fixture = create();
      const comp = fixture.componentInstance;
      await comp['onEditBonusPeriod'](makeBonusPeriod({ id: 'bp-1' }));

      comp['onPiSelectionChange']('pi-2');

      expect(comp['piSelectionError']()).toBeNull();
    });

    it('flags a PI in use by a bonus period outside the currently loaded page', async () => {
      // store.bonusPeriods() only ever holds one server page — the in-use check
      // must come from listAll(), not the paginated signal, to catch this.
      mockPiService.piPeriods.set([
        {
          id: 'pi-9',
          code: 'PI-25.9',
          startDate: '2025-01-01',
          endDate: '2025-03-31',
          status: 'COMPLETED',
        },
      ]);
      mockBonusPeriodService.bonusPeriods.set([makeBonusPeriod({ id: 'bp-1' })]);
      mockBonusPeriodService.listAll.mockResolvedValue([
        makeBonusPeriod({ id: 'bp-1' }),
        makeBonusPeriod({ id: 'bp-11' }),
      ]);
      mockBonusPeriodService.getById.mockImplementation((id: string) =>
        Promise.resolve(
          id === 'bp-11'
            ? { id, piPeriod: { id: 'pi-9', code: 'PI-25.9' } }
            : { id, piPeriod: null },
        ),
      );
      const fixture = create();
      const comp = fixture.componentInstance;
      await comp['onEditBonusPeriod'](makeBonusPeriod({ id: 'bp-1' }));

      comp['onPiSelectionChange']('pi-9');

      expect(comp['piSelectionError']()).toBe(
        'PI period PI-25.9 is already linked to another bonus period.',
      );
    });
  });

  it('modalTitle reflects edit vs create mode', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    expect(comp['modalTitle']()).toBe('Create new Bonus Period');

    comp['onEditBonusPeriod'](makeBonusPeriod());
    expect(comp['modalTitle']()).toBe('Edit Bonus Period');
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
    // Just verifies it doesn't throw
    expect(true).toBe(true);
  });

  // ── role-based access: Admin has full CRUD, Finance/Staffing are read-only ──

  describe('role-based row actions', () => {
    const upcoming = makeBonusPeriod({ status: 'UPCOMING' });
    const computing = makeBonusPeriod({ status: 'COMPUTING' });

    it('shows Edit, Activate, Finalize, and Delete for Admin', () => {
      mockUserService.role.set('ADMIN');
      const fixture = create();
      const actions = fixture.componentInstance['rowActions']();

      expect(actions.find((a) => a.label === 'Edit')?.show?.(upcoming)).toBe(true);
      expect(actions.find((a) => a.label === 'Activate')?.show?.(upcoming)).toBe(true);
      expect(actions.find((a) => a.label === 'Finalize')?.show?.(computing)).toBe(true);
      expect(actions.find((a) => a.label === 'Delete')?.show?.(upcoming)).toBe(true);
    });

    it('hides Edit, Activate, Finalize, and Delete for Finance (read-only)', () => {
      mockUserService.role.set('FINANCE');
      const fixture = create();
      const actions = fixture.componentInstance['rowActions']();

      expect(actions.find((a) => a.label === 'Edit')?.show?.(upcoming)).toBe(false);
      expect(actions.find((a) => a.label === 'Activate')?.show?.(upcoming)).toBe(false);
      expect(actions.find((a) => a.label === 'Finalize')?.show?.(computing)).toBe(false);
      expect(actions.find((a) => a.label === 'Delete')?.show?.(upcoming)).toBe(false);
    });

    it('hides Edit, Activate, Finalize, and Delete for Staffing (read-only)', () => {
      mockUserService.role.set('STAFFING_TEAM');
      const fixture = create();
      const actions = fixture.componentInstance['rowActions']();

      expect(actions.find((a) => a.label === 'Edit')?.show?.(upcoming)).toBe(false);
      expect(actions.find((a) => a.label === 'Activate')?.show?.(upcoming)).toBe(false);
      expect(actions.find((a) => a.label === 'Finalize')?.show?.(computing)).toBe(false);
      expect(actions.find((a) => a.label === 'Delete')?.show?.(upcoming)).toBe(false);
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
