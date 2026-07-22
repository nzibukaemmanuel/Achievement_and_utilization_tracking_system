import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { BonusScoresPageComponent } from './bonus-scores-page.component';
import { BonusScoresService } from '@core/services/bonus-scores/bonus-scores.service';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { ToastService } from '@core/services/toast/toast.service';
import { UserService } from '@core/services/user/user.service';
import type { EarnedBonusItem } from '@core/types/bonus-scores.types';
import type { EmployeeScoreGroup } from '@core/types/bonus-calculator.types';
import type { BonusScoresStore } from '@store/bonus-scores.store';
import type { BreadcrumbItem } from '@shared/components/breadcrumb/breadcrumb.component';
import type { BonusDetailRow } from '@shared/components/add-modal/add-modal.component';

/** Exposes the component's protected members needed by these tests, without an `any` cast. */
interface BonusScoresPageTestAccess {
  store: InstanceType<typeof BonusScoresStore>;
  isAdmin: () => boolean;
  lastCalculatedLabel: () => string;
  bonusSeniorityLabel: () => string;
  bonusRows: () => BonusDetailRow[];
  breadcrumbs: () => BreadcrumbItem[];
  onBonusPeriodSelect: (id: string) => void;
  openModal: (bonus: EarnedBonusItem) => void;
}

const asTestable = (component: BonusScoresPageComponent): BonusScoresPageTestAccess =>
  component as unknown as BonusScoresPageTestAccess;

const mockBonusScoresService = {
  bonuses: vi.fn<() => EarnedBonusItem[]>(() => []),
  bonusesMeta: vi.fn(() => ({ totalPages: 0, totalElements: 0 })),
  bonusesLoading: vi.fn(() => false),
  computing: vi.fn(() => false),
  monthlyLoading: vi.fn(() => false),
  monthlyGroups: vi.fn<() => EmployeeScoreGroup[]>(() => []),
  seniorityMap: vi.fn(() => new Map<string, string>()),
  projectMap: vi.fn(() => new Map<string, string>()),
  lastComputedAt: vi.fn<() => string | null>(() => null),
  loadEarnedBonuses: vi.fn().mockResolvedValue(undefined),
  loadEnrichmentData: vi.fn().mockResolvedValue(undefined),
  computeScores: vi.fn().mockResolvedValue(undefined),
  loadMonthlyGroups: vi.fn().mockResolvedValue(undefined),
};

const mockBonusPeriodService = {
  load: vi.fn().mockResolvedValue(undefined),
  bonusPeriods: vi.fn(() => []),
};

const mockToast = { success: vi.fn(), error: vi.fn() };
const mockUserService = { role: vi.fn<() => string | null>(() => null) };
const mockRouter = { navigate: vi.fn().mockResolvedValue(true) };
const mockRoute = {
  params: of({ view: 'staffing' }),
  snapshot: { queryParams: {}, params: { view: 'staffing' } },
};

describe('BonusScoresPageComponent', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [BonusScoresPageComponent],
      providers: [
        { provide: BonusScoresService, useValue: mockBonusScoresService },
        { provide: BonusPeriodService, useValue: mockBonusPeriodService },
        { provide: ToastService, useValue: mockToast },
        { provide: UserService, useValue: mockUserService },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: mockRoute },
      ],
    });
    // Minimal template that satisfies the two required viewChild template refs.
    TestBed.overrideComponent(BonusScoresPageComponent, {
      set: {
        template: `
          <ng-template #nameCellTpl let-item>{{item?.employee?.fullName}}</ng-template>
          <ng-template #chevronCellTpl let-item>></ng-template>
        `,
      },
    });
  });

  it('creates the component', () => {
    const fixture = TestBed.createComponent(BonusScoresPageComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders without errors after detectChanges', () => {
    const fixture = TestBed.createComponent(BonusScoresPageComponent);
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  describe('ngOnInit - no bonusPeriodId in queryParams', () => {
    it('loads bonus periods', async () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(mockBonusPeriodService.load).toHaveBeenCalled();
    });

    it('initialises store with null when no bonus periods exist', async () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      vi.spyOn(asTestable(fixture.componentInstance).store, 'initialize').mockResolvedValue(
        undefined,
      );
      fixture.detectChanges();
      await fixture.whenStable();
      expect(asTestable(fixture.componentInstance).store.initialize).toHaveBeenCalledWith(null);
    });
  });

  describe('ngOnInit - bonusPeriodId in queryParams', () => {
    beforeEach(() => {
      TestBed.overrideProvider(ActivatedRoute, {
        useValue: {
          params: of({ view: 'staffing' }),
          snapshot: { queryParams: { bonusPeriodId: 'bp-99' }, params: { view: 'staffing' } },
        },
      });
    });

    it('initialises store with bonusPeriodId from queryParams', async () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      vi.spyOn(asTestable(fixture.componentInstance).store, 'initialize').mockResolvedValue(
        undefined,
      );
      fixture.detectChanges();
      await fixture.whenStable();
      expect(asTestable(fixture.componentInstance).store.initialize).toHaveBeenCalledWith('bp-99');
    });

    it('updates breadcrumb back-link to include bonusPeriodId', async () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      vi.spyOn(asTestable(fixture.componentInstance).store, 'initialize').mockResolvedValue(
        undefined,
      );
      fixture.detectChanges();
      await fixture.whenStable();
      const breadcrumbs = asTestable(fixture.componentInstance).breadcrumbs();
      expect(breadcrumbs[0].queryParams).toEqual({ bonusPeriodId: 'bp-99' });
    });

    it('does not load bonus periods a second time from the page when bonusPeriodId is present', async () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      vi.spyOn(asTestable(fixture.componentInstance).store, 'initialize').mockResolvedValue(
        undefined,
      );
      fixture.detectChanges();
      await fixture.whenStable();
      // The store's onInit hook always loads the list once; the page itself should not
      // trigger a second load when a bonusPeriodId is already present in the URL.
      expect(mockBonusPeriodService.load).toHaveBeenCalledTimes(1);
    });
  });

  describe('computed properties', () => {
    it('isAdmin is false when role is null', () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      expect(asTestable(fixture.componentInstance).isAdmin()).toBe(false);
    });

    it('lastCalculatedLabel is empty string when lastComputedAt is null', () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      expect(asTestable(fixture.componentInstance).lastCalculatedLabel()).toBe('');
    });

    it('bonusSeniorityLabel is empty string when no employee selected', () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      expect(asTestable(fixture.componentInstance).bonusSeniorityLabel()).toBe('');
    });

    it('bonusRows is empty array when store has no monthly groups', () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      expect(asTestable(fixture.componentInstance).bonusRows()).toEqual([]);
    });
  });

  describe('onBonusPeriodSelect()', () => {
    it('calls store.selectBonusPeriod with the given id', () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      const c = asTestable(fixture.componentInstance);
      vi.spyOn(c.store, 'selectBonusPeriod').mockResolvedValue(undefined);
      c.onBonusPeriodSelect('bp-1');
      expect(c.store.selectBonusPeriod).toHaveBeenCalledWith('bp-1');
    });

    it('navigates to update queryParams when id is non-empty', () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      const c = asTestable(fixture.componentInstance);
      vi.spyOn(c.store, 'selectBonusPeriod').mockResolvedValue(undefined);
      c.onBonusPeriodSelect('bp-1');
      expect(mockRouter.navigate).toHaveBeenCalledWith(
        [],
        expect.objectContaining({ queryParams: { bonusPeriodId: 'bp-1' } }),
      );
    });

    it('updates breadcrumbs back-link with bonusPeriodId when id is non-empty', () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      const c = asTestable(fixture.componentInstance);
      vi.spyOn(c.store, 'selectBonusPeriod').mockResolvedValue(undefined);
      c.onBonusPeriodSelect('bp-1');
      const breadcrumbs = c.breadcrumbs();
      expect(breadcrumbs[0].queryParams).toEqual({ bonusPeriodId: 'bp-1' });
    });

    it('clears breadcrumb queryParams when id is empty', () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      const c = asTestable(fixture.componentInstance);
      vi.spyOn(c.store, 'selectBonusPeriod').mockResolvedValue(undefined);
      c.onBonusPeriodSelect('');
      const breadcrumbs = c.breadcrumbs();
      expect(breadcrumbs[0].queryParams).toBeUndefined();
    });
  });

  describe('openModal()', () => {
    it('calls store.selectEmployee with the bonus item', () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      const c = asTestable(fixture.componentInstance);
      vi.spyOn(c.store, 'selectEmployee').mockResolvedValue(undefined);
      const bonus: EarnedBonusItem = {
        id: 'b-1',
        employee: { id: 'emp-1', fullName: 'Alice' },
        score: 0,
        amount: 0,
      };
      c.openModal(bonus);
      expect(c.store.selectEmployee).toHaveBeenCalledWith(bonus);
    });
  });
});

describe('BonusScoresPageComponent - real template', () => {
  const makeBonus = (overrides: Partial<EarnedBonusItem> = {}): EarnedBonusItem => ({
    id: 'b-1',
    employee: { id: 'emp-1', fullName: 'Jane Doe' },
    score: 85.5,
    amount: 1200,
    ...overrides,
  });

  beforeEach(() => {
    vi.clearAllMocks();
    // Reset service mocks to their default (non-loading, empty) behaviour before each test
    // since previous tests may have overridden them via mockReturnValueOnce/mockImplementation.
    mockBonusScoresService.bonuses.mockReturnValue([]);
    mockBonusScoresService.bonusesMeta.mockReturnValue({ totalPages: 0, totalElements: 0 });
    mockBonusScoresService.bonusesLoading.mockReturnValue(false);
    mockBonusScoresService.computing.mockReturnValue(false);
    mockBonusScoresService.monthlyLoading.mockReturnValue(false);
    mockBonusScoresService.monthlyGroups.mockReturnValue([]);
    mockBonusScoresService.seniorityMap.mockReturnValue(new Map<string, string>());
    mockBonusScoresService.projectMap.mockReturnValue(new Map<string, string>());
    mockBonusScoresService.lastComputedAt.mockReturnValue(null);
    mockUserService.role.mockReturnValue(null);

    TestBed.configureTestingModule({
      imports: [BonusScoresPageComponent],
      providers: [
        { provide: BonusScoresService, useValue: mockBonusScoresService },
        { provide: BonusPeriodService, useValue: mockBonusPeriodService },
        { provide: ToastService, useValue: mockToast },
        { provide: UserService, useValue: mockUserService },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: mockRoute },
      ],
    });
    // No template override here — the real templateUrl HTML is rendered.
  });

  it('shows the spinner while loading and hides the table/empty-state', () => {
    mockBonusScoresService.bonusesLoading.mockReturnValue(true);
    const fixture = TestBed.createComponent(BonusScoresPageComponent);
    fixture.detectChanges();

    const spinner = fixture.nativeElement.querySelector('auts-spinner');
    expect(spinner).toBeTruthy();
    expect(fixture.nativeElement.querySelector('auts-empty-state')).toBeNull();
    expect(fixture.nativeElement.querySelector('auts-table')).toBeNull();
  });

  it('shows the empty-state when there are no bonuses', () => {
    mockBonusScoresService.bonuses.mockReturnValue([]);
    const fixture = TestBed.createComponent(BonusScoresPageComponent);
    fixture.detectChanges();

    const emptyState = fixture.nativeElement.querySelector('auts-empty-state');
    expect(emptyState).toBeTruthy();
    expect(fixture.nativeElement.querySelector('auts-table')).toBeNull();
  });

  it('renders the table with rows when there are bonuses', () => {
    mockBonusScoresService.bonuses.mockReturnValue([
      makeBonus(),
      makeBonus({ id: 'b-2', employee: { id: 'emp-2', fullName: 'John Smith' }, score: 40 }),
    ]);
    mockBonusScoresService.bonusesMeta.mockReturnValue({ totalPages: 1, totalElements: 2 });

    const fixture = TestBed.createComponent(BonusScoresPageComponent);
    fixture.detectChanges();

    const table = fixture.nativeElement.querySelector('auts-table');
    expect(table).toBeTruthy();
    expect(fixture.nativeElement.querySelector('auts-empty-state')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Jane Doe');
    expect(fixture.nativeElement.textContent).toContain('John Smith');
    expect(fixture.nativeElement.querySelector('auts-pagination')).toBeTruthy();
  });

  it('shows the admin tab-nav when isAdmin() is true', () => {
    mockUserService.role.mockReturnValue('ADMIN');
    // auts-tab-nav uses routerLinkActive, which subscribes to real router events, so this
    // test needs a real Router (provideRouter) instead of the plain { navigate } stub.
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [BonusScoresPageComponent],
      providers: [
        { provide: BonusScoresService, useValue: mockBonusScoresService },
        { provide: BonusPeriodService, useValue: mockBonusPeriodService },
        { provide: ToastService, useValue: mockToast },
        { provide: UserService, useValue: mockUserService },
        { provide: ActivatedRoute, useValue: mockRoute },
        provideRouter([]),
      ],
    });
    const fixture = TestBed.createComponent(BonusScoresPageComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('auts-tab-nav')).toBeTruthy();
  });

  it('hides the admin tab-nav when isAdmin() is false', () => {
    mockUserService.role.mockReturnValue('DELIVERY_COACH');
    const fixture = TestBed.createComponent(BonusScoresPageComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('auts-tab-nav')).toBeNull();
  });

  it('shows the bonus detail modal once an employee is selected', async () => {
    const bonus = makeBonus();
    mockBonusScoresService.bonuses.mockReturnValue([bonus]);
    mockBonusScoresService.seniorityMap.mockReturnValue(new Map([['emp-1', 'SA']]));

    const fixture = TestBed.createComponent(BonusScoresPageComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('auts-add-modal')).toBeNull();

    const c = asTestable(fixture.componentInstance);
    await c.store.selectEmployee(bonus);
    fixture.detectChanges();

    const modal = fixture.nativeElement.querySelector('auts-add-modal');
    expect(modal).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Jane Doe');
  });

  it('closes the modal when store.closeModal is invoked', async () => {
    const bonus = makeBonus();
    mockBonusScoresService.bonuses.mockReturnValue([bonus]);

    const fixture = TestBed.createComponent(BonusScoresPageComponent);
    fixture.detectChanges();
    const c = asTestable(fixture.componentInstance);
    await c.store.selectEmployee(bonus);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('auts-add-modal')).toBeTruthy();

    c.store.closeModal();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('auts-add-modal')).toBeNull();
  });

  it('opens the modal via a row click on the rendered table', async () => {
    const bonus = makeBonus();
    mockBonusScoresService.bonuses.mockReturnValue([bonus]);

    const fixture = TestBed.createComponent(BonusScoresPageComponent);
    fixture.detectChanges();

    const c = asTestable(fixture.componentInstance);
    vi.spyOn(c.store, 'selectEmployee');
    const row = fixture.nativeElement.querySelector('tbody tr');
    expect(row).toBeTruthy();
    row.dispatchEvent(new Event('click', { bubbles: true }));
    fixture.detectChanges();

    expect(c.store.selectEmployee).toHaveBeenCalledWith(bonus);
  });

  it('shows the "Last calculated" label when lastComputedAt is set', () => {
    mockBonusScoresService.lastComputedAt.mockReturnValue('2026-05-01T00:00:00.000Z');
    const fixture = TestBed.createComponent(BonusScoresPageComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Last calculated:');
  });

  it('does not show the "Last calculated" label when lastComputedAt is null', () => {
    mockBonusScoresService.lastComputedAt.mockReturnValue(null);
    const fixture = TestBed.createComponent(BonusScoresPageComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('Last calculated:');
  });
});
