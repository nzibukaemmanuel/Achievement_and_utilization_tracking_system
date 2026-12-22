import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { BonusScoresPageComponent } from './bonus-scores-page.component';
import { BonusScoresService } from '@core/services/bonus-scores/bonus-scores.service';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { EarnedBonusItem, MonthlyEarnedBonusItem } from '@core/types/bonus-scores.types';
import type { BonusScoresStore } from '@store/bonus-scores.store';
import type { BreadcrumbItem } from '@shared/components/breadcrumb/breadcrumb.component';
import type { BonusDetailRow } from '@shared/components/add-modal/add-modal.component';

interface BonusScoresPageTestAccess {
  store: InstanceType<typeof BonusScoresStore>;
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
  monthlyEarnedBonuses: vi.fn<() => MonthlyEarnedBonusItem[]>(() => []),
  seniorityMap: vi.fn(() => new Map<string, string>()),
  projectMap: vi.fn(() => new Map<string, string>()),
  lastComputedAt: vi.fn<() => string | null>(() => null),
  loadEarnedBonuses: vi.fn().mockResolvedValue(undefined),
  loadEnrichmentData: vi.fn().mockResolvedValue(undefined),
  computeScores: vi.fn().mockResolvedValue(undefined),
  loadMonthlyEarnedBonuses: vi.fn().mockResolvedValue(undefined),
};

const mockBonusPeriodService = {
  load: vi.fn().mockResolvedValue(undefined),
  loadIfNeeded: vi.fn(),
  bonusPeriods: vi.fn<() => { id: string; code: string; startDate: string; endDate: string }[]>(
    () => [],
  ),
};

const mockToast = { success: vi.fn(), error: vi.fn() };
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
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: mockRoute },
      ],
    });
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
      expect(mockBonusPeriodService.loadIfNeeded).toHaveBeenCalled();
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
      expect(mockBonusPeriodService.loadIfNeeded).toHaveBeenCalledTimes(1);
    });
  });

  describe('computed properties', () => {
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
        employee: { id: 'emp-1', fullName: 'Alice', country: 'GHANA' },
        score: 0,
        amount: 0,
        maxBonus: 0,
      };
      c.openModal(bonus);
      expect(c.store.selectEmployee).toHaveBeenCalledWith(bonus);
    });
  });
});

describe('BonusScoresPageComponent - real template', () => {
  const makeBonus = (overrides: Partial<EarnedBonusItem> = {}): EarnedBonusItem => ({
    id: 'b-1',
    employee: { id: 'emp-1', fullName: 'Jane Doe', country: 'GHANA' },
    score: 85.5,
    amount: 1200,
    maxBonus: 2000,
    ...overrides,
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mockBonusScoresService.bonuses.mockReturnValue([]);
    mockBonusScoresService.bonusesMeta.mockReturnValue({ totalPages: 0, totalElements: 0 });
    mockBonusScoresService.bonusesLoading.mockReturnValue(false);
    mockBonusScoresService.computing.mockReturnValue(false);
    mockBonusScoresService.monthlyLoading.mockReturnValue(false);
    mockBonusScoresService.monthlyEarnedBonuses.mockReturnValue([]);
    mockBonusScoresService.seniorityMap.mockReturnValue(new Map<string, string>());
    mockBonusScoresService.projectMap.mockReturnValue(new Map<string, string>());
    mockBonusScoresService.lastComputedAt.mockReturnValue(null);

    TestBed.configureTestingModule({
      imports: [BonusScoresPageComponent],
      providers: [
        { provide: BonusScoresService, useValue: mockBonusScoresService },
        { provide: BonusPeriodService, useValue: mockBonusPeriodService },
        { provide: ToastService, useValue: mockToast },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: mockRoute },
      ],
    });
  });

  it('shows an overlay spinner while loading, keeping the table mounted and hiding the empty-state', () => {
    mockBonusScoresService.bonusesLoading.mockReturnValue(true);
    const fixture = TestBed.createComponent(BonusScoresPageComponent);
    fixture.detectChanges();

    const spinner = fixture.nativeElement.querySelector('auts-spinner');
    expect(spinner).toBeTruthy();
    expect(fixture.nativeElement.querySelector('auts-empty-state')).toBeNull();
    expect(fixture.nativeElement.querySelector('auts-table')).toBeTruthy();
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
      makeBonus({
        id: 'b-2',
        employee: { id: 'emp-2', fullName: 'John Smith', country: 'RWANDA' },
        score: 40,
      }),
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

  it('does not show a tab-nav', () => {
    const fixture = TestBed.createComponent(BonusScoresPageComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('auts-tab-nav')).toBeNull();
  });

  it('renders the bonus period label inside the table title, not as standalone text', async () => {
    mockBonusScoresService.bonuses.mockReturnValue([makeBonus()]);
    mockBonusPeriodService.bonusPeriods.mockReturnValue([
      { id: 'bp-1', code: 'BP-25.2', startDate: '2026-03-01', endDate: '2026-05-31' },
    ]);
    const fixture = TestBed.createComponent(BonusScoresPageComponent);
    const c = asTestable(fixture.componentInstance);
    await c.store.initialize('bp-1');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h2')?.textContent).toContain('Bonus Scores');
    expect(fixture.nativeElement.querySelector('p.font-poppins')).toBeNull();

    mockBonusPeriodService.bonusPeriods.mockReturnValue([]);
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

  describe('export', () => {
    const exportButton = (root: HTMLElement): HTMLButtonElement | null =>
      root.querySelector('[data-export-dropdown] button');
    const menuLabels = (root: HTMLElement): string[] =>
      Array.from(root.querySelectorAll<HTMLElement>('[data-export-dropdown] button'))
        .slice(1)
        .map((b) => b.textContent?.trim() ?? '');

    const withBonuses = () => {
      mockBonusScoresService.bonuses.mockReturnValue([makeBonus()]);
      mockBonusScoresService.bonusesMeta.mockReturnValue({ totalPages: 1, totalElements: 1 });
    };

    it('shows an Export button beside the filters', () => {
      withBonuses();
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      expect(exportButton(fixture.nativeElement)?.textContent).toContain('Export');
    });

    it('is disabled when there are no bonus scores to export', () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      expect(exportButton(fixture.nativeElement)?.disabled).toBe(true);
    });

    it('is disabled while the list loads', () => {
      withBonuses();
      mockBonusScoresService.bonusesLoading.mockReturnValue(true);
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      expect(exportButton(fixture.nativeElement)?.disabled).toBe(true);
    });

    it('is enabled when there are bonus scores', () => {
      withBonuses();
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      expect(exportButton(fixture.nativeElement)?.disabled).toBe(false);
    });

    it('offers Excel and PDF when clicked', () => {
      withBonuses();
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      expect(menuLabels(fixture.nativeElement)).toEqual([]);
      exportButton(fixture.nativeElement)?.click();
      fixture.detectChanges();
      expect(menuLabels(fixture.nativeElement)).toEqual(['Excel (.xlsx)', 'PDF (.pdf)']);
    });

    it('exports in the chosen format and closes the menu', () => {
      withBonuses();
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      const store = asTestable(fixture.componentInstance).store;
      const exportScores = vi.spyOn(store, 'exportScores').mockResolvedValue(undefined);
      fixture.detectChanges();
      exportButton(fixture.nativeElement)?.click();
      fixture.detectChanges();
      fixture.nativeElement.querySelectorAll('[data-export-dropdown] button')[2].click();
      fixture.detectChanges();
      expect(exportScores).toHaveBeenCalledWith('pdf');
      expect(menuLabels(fixture.nativeElement)).toEqual([]);
    });

    it('closes the menu when the user clicks elsewhere', () => {
      withBonuses();
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      exportButton(fixture.nativeElement)?.click();
      fixture.detectChanges();
      document.body.click();
      fixture.detectChanges();
      expect(menuLabels(fixture.nativeElement)).toEqual([]);
    });
  });
});
