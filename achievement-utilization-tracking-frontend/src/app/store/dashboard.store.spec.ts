import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { vi } from 'vitest';
import { DashboardStore } from './dashboard.store';
import { DashboardService } from '@core/services/dashboard/dashboard.service';
import { ThemeService } from '@core/services/theme/theme.service';
import { UserService } from '@core/services/user/user.service';
import { UserRole } from '@core/enums/user-role.enum';
import { BonusExpenditureExportService } from '@core/services/bonus-expenditure/bonus-expenditure-export.service';
import type {
  DashboardPiRow,
  DashboardPiItem,
  DashboardPiSummary,
  DashboardBonusPeriodSummary,
  WorkforceTrendData,
  BonusExpenditureReportData,
  BonusCountryReport,
} from '@core/types/dashboard.types';
import type { BonusPeriodListItem } from '@core/types/bonus-period.types';

const makePiRow = (overrides: Partial<DashboardPiRow> = {}): DashboardPiRow => ({
  id: '1',
  code: 'PI-25.1',
  startDate: '2025-01-01',
  createdAt: '2025-01-01',
  status: 'ONGOING',
  ...overrides,
});

const makeBonusPeriod = (overrides: Partial<BonusPeriodListItem> = {}): BonusPeriodListItem => ({
  id: 'bp-1',
  code: 'BP-26.1',
  startDate: '2026-01-01',
  endDate: '2026-04-30',
  status: 'ACTIVE',
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
  ...overrides,
});

describe('DashboardStore', () => {
  let mockService: {
    loading: ReturnType<typeof signal<boolean>>;
    pi: ReturnType<typeof signal<DashboardPiSummary>>;
    bonusPeriod: ReturnType<typeof signal<DashboardBonusPeriodSummary>>;
    workforceTrend: ReturnType<typeof signal<WorkforceTrendData | null>>;
    allocationLoading: ReturnType<typeof signal<boolean>>;
    bonusWorkforceTrend: ReturnType<typeof signal<WorkforceTrendData | null>>;
    bonusExpenditureReport: ReturnType<typeof signal<BonusExpenditureReportData | null>>;
    bonusCountryReports: ReturnType<typeof signal<BonusCountryReport[]>>;
    bonusExpenditureLoading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
    loadIfNeeded: ReturnType<typeof vi.fn>;
    fetchWorkforceTrend: ReturnType<typeof vi.fn>;
    fetchBonusExpenditure: ReturnType<typeof vi.fn>;
    fetchOverviewByBonusPeriod: ReturnType<typeof vi.fn>;
    fetchTopProjectsForPi: ReturnType<typeof vi.fn>;
    getBonusPeriodPiId: ReturnType<typeof vi.fn>;
  };

  const mockThemeService = { isDark: vi.fn(() => false) };
  const mockExportService = {
    exportAsExcel: vi.fn().mockResolvedValue(undefined),
    exportAsPdf: vi.fn(),
    exportAsCsv: vi.fn(),
  };
  const mockUserService = { role: signal('') };

  const create = () => {
    TestBed.configureTestingModule({
      providers: [
        DashboardStore,
        { provide: DashboardService, useValue: mockService },
        { provide: ThemeService, useValue: mockThemeService },
        { provide: BonusExpenditureExportService, useValue: mockExportService },
        { provide: UserService, useValue: mockUserService },
      ],
    });
    return TestBed.inject(DashboardStore);
  };

  beforeEach(() => {
    mockService = {
      loading: signal(false),
      pi: signal<DashboardPiSummary>({
        active: { id: 'pi-1', code: 'PI-25.1' },
        totalProjects: 10,
        totalInactivePis: 3,
        recentPis: [],
        allPiPeriods: [],
        topProjects: [],
      }),
      bonusPeriod: signal<DashboardBonusPeriodSummary>({
        active: { id: 'bp-1', code: 'BP-26.1' },
        allBonusPeriods: [],
        projectTypeSlices: [],
      }),
      workforceTrend: signal<WorkforceTrendData | null>(null),
      allocationLoading: signal(false),
      bonusWorkforceTrend: signal<WorkforceTrendData | null>(null),
      bonusExpenditureReport: signal<BonusExpenditureReportData | null>(null),
      bonusCountryReports: signal<BonusCountryReport[]>([]),
      bonusExpenditureLoading: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
      loadIfNeeded: vi.fn(),
      fetchWorkforceTrend: vi.fn().mockResolvedValue(undefined),
      fetchBonusExpenditure: vi.fn().mockResolvedValue(undefined),
      fetchOverviewByBonusPeriod: vi.fn().mockResolvedValue(undefined),
      fetchTopProjectsForPi: vi.fn().mockResolvedValue(undefined),
      getBonusPeriodPiId: vi.fn().mockResolvedValue(null),
    };
    mockUserService.role.set('');
  });

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('calls service.loadIfNeeded() on init', () => {
    create();
    expect(mockService.loadIfNeeded).toHaveBeenCalledTimes(1);
  });

  describe('summary selectors', () => {
    it('exposes loading from the service', () => {
      mockService.loading.set(true);
      const store = create();
      expect(store.loading()).toBe(true);
    });

    it('builds the four stat cards, formatting numbers as strings', () => {
      const store = create();
      expect(store.statCards()).toEqual([
        { label: 'JUST ENDED PI', value: 'PI-25.1' },
        { label: 'JUST ENDED BONUS PERIOD', value: 'BP-26.1' },
        { label: 'TOTAL NUMBER OF PROJECTS', value: '10' },
        { label: 'TOTAL NUMBER OF INACTIVE PIs', value: '3' },
      ]);
    });

    it('falls back to a dash when there is no active PI', () => {
      mockService.pi.update((s) => ({ ...s, active: null }));
      const store = create();
      expect(store.statCards()[0].value).toBe('—');
    });

    it('falls back to a dash when there is no just-ended Bonus Period', () => {
      mockService.bonusPeriod.update((s) => ({ ...s, active: null }));
      const store = create();
      expect(store.statCards()[1].value).toBe('—');
    });

    it('re-exposes activePiCode, activePiId and allPiPeriods', () => {
      const periods = [{ id: 'p1' } as DashboardPiItem];
      mockService.pi.update((s) => ({ ...s, allPiPeriods: periods }));
      const store = create();
      expect(store.activePiCode()).toBe('PI-25.1');
      expect(store.activePiId()).toBe('pi-1');
      expect(store.allPiPeriods()).toBe(periods);
    });

    it('re-exposes allBonusPeriods, justEndedBonusPeriodId and justEndedBonusPeriodCode', () => {
      const periods = [makeBonusPeriod()];
      mockService.bonusPeriod.update((s) => ({ ...s, allBonusPeriods: periods }));
      const store = create();
      expect(store.allBonusPeriods()).toBe(periods);
      expect(store.justEndedBonusPeriodId()).toBe('bp-1');
      expect(store.justEndedBonusPeriodCode()).toBe('BP-26.1');
    });

    it('recentBonusPeriods returns only the first 5 of allBonusPeriods', () => {
      const periods = Array.from({ length: 7 }, (_, i) => makeBonusPeriod({ id: `bp-${i}` }));
      mockService.bonusPeriod.update((s) => ({ ...s, allBonusPeriods: periods }));
      const store = create();
      expect(store.recentBonusPeriods()).toHaveLength(5);
      expect(store.recentBonusPeriods()).toEqual(periods.slice(0, 5));
    });
  });

  describe('loadBonusComposition', () => {
    it('delegates to the service with the given Bonus Period id', () => {
      const store = create();
      store.loadBonusComposition('bp-1');
      expect(mockService.fetchOverviewByBonusPeriod).toHaveBeenCalledWith('bp-1');
    });

    it('delegates with null when there is no selection', () => {
      const store = create();
      store.loadBonusComposition(null);
      expect(mockService.fetchOverviewByBonusPeriod).toHaveBeenCalledWith(null);
    });
  });

  describe('loadTopProjectsForPi', () => {
    it('delegates to the service with the given PI id', () => {
      const store = create();
      store.loadTopProjectsForPi('pi-2');
      expect(mockService.fetchTopProjectsForPi).toHaveBeenCalledWith('pi-2');
    });

    it('delegates with null when there is no selection', () => {
      const store = create();
      store.loadTopProjectsForPi(null);
      expect(mockService.fetchTopProjectsForPi).toHaveBeenCalledWith(null);
    });
  });

  describe('bar chart selectors', () => {
    beforeEach(() => {
      mockService.pi.update((s) => ({
        ...s,
        topProjects: [
          { name: 'Alpha', score: 90 },
          { name: 'Beta', score: 70 },
        ],
      }));
    });

    it('maps top projects into a single score series', () => {
      const store = create();
      expect(store.barSeries()).toEqual([{ name: 'Score', data: [90, 70] }]);
    });

    it('uses project names as bar categories', () => {
      const store = create();
      expect(store.barCategories()).toEqual(['Alpha', 'Beta']);
    });

    it('slices the colour palette to the number of projects', () => {
      const store = create();
      expect(store.barColors()).toHaveLength(2);
    });

    it('returns the full palette when there are no projects', () => {
      mockService.pi.update((s) => ({ ...s, topProjects: [] }));
      const store = create();
      expect(store.barColors().length).toBeGreaterThan(0);
    });

    it('builds legend items pairing each project with a colour', () => {
      const store = create();
      const legend = store.barLegendItems();
      expect(legend).toHaveLength(2);
      expect(legend[0].name).toBe('Alpha');
      expect(typeof legend[0].color).toBe('string');
    });
  });

  describe('pie chart selectors', () => {
    beforeEach(() => {
      mockService.bonusPeriod.update((s) => ({
        ...s,
        projectTypeSlices: [
          { label: 'Client Billable', count: 4, percentage: 50 },
          { label: 'Internal Approved', count: 4, percentage: 50 },
        ],
      }));
    });

    it('maps slices to a percentage series', () => {
      const store = create();
      expect(store.pieSeries()).toEqual([50, 50]);
    });

    it('maps slices to labels', () => {
      const store = create();
      expect(store.pieLabels()).toEqual(['Client Billable', 'Internal Approved']);
    });

    it('assigns one colour per slice', () => {
      const store = create();
      expect(store.pieColors()).toHaveLength(2);
    });
  });

  describe('allocation selectors', () => {
    const trend: WorkforceTrendData = {
      piPeriodId: 'pi-1',
      piTotalHeadcount: 42,
      avgPerMonth: 14,
      largestGroup: 'Associate',
      monthlyTotals: [],
      rows: [],
    };

    it('shows dashes in allocation stat cards when no trend is loaded', () => {
      const store = create();
      const cards = store.allocationStatCards();
      expect(cards.map((c) => c.value)).toEqual(['—', '—', '—']);
    });

    it('shows TOTAL FTE label and correct values when trend is loaded', () => {
      mockService.workforceTrend.set(trend);
      const store = create();
      const cards = store.allocationStatCards();
      expect(cards[1].label).toBe('TOTAL FTE');
      expect(cards[0].value).toBe('42');
      expect(cards[2].value).toBe('Associate');
    });

    it('TOTAL FTE label does not change in team mode', () => {
      mockService.workforceTrend.set(trend);
      const store = create();
      store.setAllocationViewMode('team');
      expect(store.allocationStatCards()[1].label).toBe('TOTAL FTE');
    });

    it('re-exposes allocationLoading and workforceTrend', () => {
      mockService.allocationLoading.set(true);
      mockService.workforceTrend.set(trend);
      const store = create();
      expect(store.allocationLoading()).toBe(true);
      expect(store.workforceTrend()).toBe(trend);
    });
  });

  describe('recentPis / piStatusLabels', () => {
    it('re-exposes recent PIs from the service', () => {
      const rows = [makePiRow()];
      mockService.pi.update((s) => ({ ...s, recentPis: rows }));
      const store = create();
      expect(store.recentPis()).toBe(rows);
    });

    it('exposes the PI status label map', () => {
      const store = create();
      expect(store.piStatusLabels()['ONGOING']).toBe('Ongoing');
    });
  });

  describe('menu methods', () => {
    it('toggleMenu opens then closes the same id', () => {
      const store = create();
      store.toggleMenu('row-1');
      expect(store.openMenuId()).toBe('row-1');
      store.toggleMenu('row-1');
      expect(store.openMenuId()).toBeNull();
    });

    it('toggleMenu switches to a different id', () => {
      const store = create();
      store.toggleMenu('row-1');
      store.toggleMenu('row-2');
      expect(store.openMenuId()).toBe('row-2');
    });

    it('closeMenu clears the open id', () => {
      const store = create();
      store.toggleMenu('row-1');
      store.closeMenu();
      expect(store.openMenuId()).toBeNull();
    });
  });

  describe('tab + view mode methods', () => {
    it('setTab updates the active tab', () => {
      const store = create();
      store.setTab('allocation-trends');
      expect(store.activeTab()).toBe('allocation-trends');
    });

    it('setAllocationViewMode updates the view mode', () => {
      const store = create();
      store.setAllocationViewMode('team');
      expect(store.allocationViewMode()).toBe('team');
    });
  });

  describe('loadWorkforceTrend', () => {
    it('delegates to the service with the given arguments', () => {
      const store = create();
      store.loadWorkforceTrend('pi-1', 'GH', 'Engineering');
      expect(mockService.fetchWorkforceTrend).toHaveBeenCalledWith('pi-1', 'GH', 'Engineering');
    });
  });

  describe('bonus selectors', () => {
    it('bonusCountryOptions always returns Ghana and Rwanda', () => {
      const store = create();
      expect(store.bonusCountryOptions()).toEqual([
        { value: 'GHANA', label: 'Ghana' },
        { value: 'RWANDA', label: 'Rwanda' },
      ]);
    });

    it('bonusStatCards returns empty array when there are no country reports and no report', () => {
      const store = create();
      expect(store.bonusStatCards()).toEqual([]);
    });

    it('bonusStatCards returns two cards for a single-country report', () => {
      mockService.bonusExpenditureReport.set({
        piPeriodId: 'pi-1',
        country: 'GHANA',
        rows: [],
        grandTotal: 5000,
        bonusFteTotal: 2.5,
      });
      const store = create();
      const cards = store.bonusStatCards();
      expect(cards).toHaveLength(2);
      expect(cards[0].label).toBe('GRAND TOTAL BONUS FOR GHANA');
      expect(cards[0].value).toBe((5000).toLocaleString());
      expect(cards[1].label).toBe('BONUS FTE');
      expect(cards[1].value).toBe('2.50');
    });

    it('bonusStatCards returns country-specific cards plus FTE when country reports are present', () => {
      mockService.bonusCountryReports.set([
        { country: 'GHANA', grandTotal: 3000, rows: [] },
        { country: 'RWANDA', grandTotal: 2000, rows: [] },
      ]);
      mockService.bonusExpenditureReport.set({
        piPeriodId: 'pi-1',
        country: null,
        rows: [],
        grandTotal: 5000,
        bonusFteTotal: 4.0,
      });
      const store = create();
      const cards = store.bonusStatCards();
      expect(cards).toHaveLength(3);
      expect(cards[0].label).toBe('GRAND TOTAL BONUS FOR GHANA');
      expect(cards[0].value).toBe((3000).toLocaleString());
      expect(cards[1].label).toBe('GRAND TOTAL BONUS FOR RWANDA');
      expect(cards[2].label).toBe('BONUS FTE');
      expect(cards[2].value).toBe('4.00');
    });

    it('bonusStatCards grand total label has no country part when country is null', () => {
      mockService.bonusExpenditureReport.set({
        piPeriodId: 'pi-1',
        country: null,
        rows: [],
        grandTotal: 1000,
        bonusFteTotal: 1.0,
      });
      const store = create();
      expect(store.bonusStatCards()[0].label).toBe('GRAND TOTAL BONUS');
    });

    it('bonusExpenditureLoading re-exposes service signal', () => {
      mockService.bonusExpenditureLoading.set(true);
      const store = create();
      expect(store.bonusExpenditureLoading()).toBe(true);
    });

    it('bonusWorkforceTrend re-exposes service signal', () => {
      const trendValue = { piPeriodId: 'pi-1' } as WorkforceTrendData;
      mockService.bonusWorkforceTrend.set(trendValue);
      const store = create();
      expect(store.bonusWorkforceTrend()).toBe(trendValue);
    });

    it('bonusExpenditureReport re-exposes service signal', () => {
      const reportValue: BonusExpenditureReportData = {
        piPeriodId: 'pi-1',
        country: 'GHANA',
        rows: [],
        grandTotal: 100,
        bonusFteTotal: 1.0,
      };
      mockService.bonusExpenditureReport.set(reportValue);
      const store = create();
      expect(store.bonusExpenditureReport()).toBe(reportValue);
    });

    it('bonusStatCards uses FTE 0 when countryReports present but report is null', () => {
      mockService.bonusCountryReports.set([{ country: 'GHANA', grandTotal: 2000, rows: [] }]);
      const store = create();
      const cards = store.bonusStatCards();
      expect(cards[cards.length - 1]).toEqual({ label: 'BONUS FTE', value: '0.00' });
    });
  });

  describe('setBonusViewMode', () => {
    it('updates the bonus view mode', () => {
      const store = create();
      store.setBonusViewMode('bonus-fte');
      expect(store.bonusViewMode()).toBe('bonus-fte');
    });
  });

  describe('loadBonusExpenditure', () => {
    it('delegates to the service with country', () => {
      const store = create();
      store.loadBonusExpenditure('pi-1', 'GHANA');
      expect(mockService.fetchBonusExpenditure).toHaveBeenCalledWith('pi-1', 'GHANA');
    });

    it('delegates to the service with no country', () => {
      const store = create();
      store.loadBonusExpenditure('pi-2');
      expect(mockService.fetchBonusExpenditure).toHaveBeenCalledWith('pi-2', undefined);
    });
  });

  describe('loadWorkforceTrend optional args', () => {
    it('delegates with only piPeriodId', () => {
      const store = create();
      store.loadWorkforceTrend('pi-1');
      expect(mockService.fetchWorkforceTrend).toHaveBeenCalledWith('pi-1', undefined, undefined);
    });

    it('delegates with null country and null category', () => {
      const store = create();
      store.loadWorkforceTrend('pi-1', null, null);
      expect(mockService.fetchWorkforceTrend).toHaveBeenCalledWith('pi-1', null, null);
    });
  });

  describe('bonus filter state', () => {
    it('selectedBonusPeriod starts empty', () => {
      expect(create().selectedBonusPeriod()).toBe('');
    });

    it('selectedBonusPiPeriod starts empty', () => {
      expect(create().selectedBonusPiPeriod()).toBe('');
    });

    it('setBonusPeriod updates selectedBonusPeriod and resolves the linked PI via selectedBonusPiPeriod', async () => {
      mockService.getBonusPeriodPiId.mockResolvedValue('pi-1');
      const store = create();
      await store.setBonusPeriod('bp-1');
      expect(store.selectedBonusPeriod()).toBe('bp-1');
      expect(store.selectedBonusPiPeriod()).toBe('pi-1');
      expect(mockService.getBonusPeriodPiId).toHaveBeenCalledWith('bp-1');
    });

    it('selectedBonusPiPeriod resolves empty when the selected Bonus Period has no linked PI', async () => {
      mockService.getBonusPeriodPiId.mockResolvedValue(null);
      const store = create();
      await store.setBonusPeriod('bp-1');
      expect(store.selectedBonusPiPeriod()).toBe('');
    });

    it('setBonusPeriod skips the reset/refetch when called again with the already-resolved value', async () => {
      mockService.getBonusPeriodPiId.mockResolvedValue('pi-1');
      const store = create();
      await store.setBonusPeriod('bp-1');
      mockService.getBonusPeriodPiId.mockClear();
      await store.setBonusPeriod('bp-1');
      expect(mockService.getBonusPeriodPiId).not.toHaveBeenCalled();
      expect(store.selectedBonusPiPeriod()).toBe('pi-1');
    });

    it('setBonusPiDirect sets selectedBonusPiPeriod and clears selectedBonusPeriod, without resolving via a BP', async () => {
      const store = create();
      store.setBonusPiDirect('pi-2');
      expect(store.selectedBonusPeriod()).toBe('');
      expect(store.selectedBonusPiPeriod()).toBe('pi-2');
      expect(mockService.getBonusPeriodPiId).not.toHaveBeenCalled();
    });

    it('setBonusPiDirect with null clears selectedBonusPiPeriod', () => {
      const store = create();
      store.setBonusPiDirect('pi-2');
      store.setBonusPiDirect(null);
      expect(store.selectedBonusPiPeriod()).toBe('');
    });

    it('selectedBonusCountry starts empty', () => {
      expect(create().selectedBonusCountry()).toBe('');
    });

    it('setBonusCountry updates the value', () => {
      const store = create();
      store.setBonusCountry('GHANA');
      expect(store.selectedBonusCountry()).toBe('GHANA');
    });
  });

  describe('export dropdown state', () => {
    it('exportDropdownOpen starts false', () => {
      expect(create().exportDropdownOpen()).toBe(false);
    });

    it('setExportMenuOpen opens the menu and sets position', () => {
      const store = create();
      store.setExportMenuOpen(true, { top: 100, left: 200 });
      expect(store.exportDropdownOpen()).toBe(true);
      expect(store.exportMenuPosition()).toEqual({ top: 100, left: 200 });
    });

    it('setExportMenuOpen closes the menu', () => {
      const store = create();
      store.setExportMenuOpen(true, { top: 100, left: 200 });
      store.setExportMenuOpen(false);
      expect(store.exportDropdownOpen()).toBe(false);
    });

    it('closeExportDropdown sets open to false', () => {
      const store = create();
      store.setExportMenuOpen(true, { top: 0, left: 0 });
      store.closeExportDropdown();
      expect(store.exportDropdownOpen()).toBe(false);
    });
  });

  describe('bonusExpenditureDetail / bonusFteDetail / bonusMaxAmountDetail', () => {
    const trend: WorkforceTrendData = {
      piPeriodId: 'pi-1',
      piTotalHeadcount: 4,
      avgPerMonth: 2,
      largestGroup: 'Associate',
      monthlyTotals: [{ periodMonth: 1, periodYear: 2026, total: 4 }],
      rows: [
        {
          periodMonth: 1,
          periodYear: 2026,
          projectCategory: 'CLIENT',
          seniorityLevel: 'Associate',
          headcount: 4,
          totalCapacity: 0.5,
        },
      ],
    };

    it('bonusExpenditureDetail returns empty when no trend', () => {
      const store = create();
      expect(store.bonusExpenditureDetail().monthHeaders).toEqual([]);
    });

    it('bonusExpenditureDetail builds groups from headcount', () => {
      mockService.bonusWorkforceTrend.set(trend);
      const store = create();
      expect(store.bonusExpenditureDetail().monthHeaders).toEqual(['JAN']);
      expect(store.bonusExpenditureDetail().groups).toHaveLength(3);
    });

    it('bonusFteDetail uses totalCapacity', () => {
      mockService.bonusWorkforceTrend.set(trend);
      const store = create();
      const client = store.bonusFteDetail().groups.find((g) => g.category === 'CLIENT');
      expect(client?.subtotalPiTotal).toBeCloseTo(0.5, 1);
    });

    it('bonusMaxAmountDetail returns empty when report is missing', () => {
      mockService.bonusWorkforceTrend.set(trend);
      const store = create();
      expect(store.bonusMaxAmountDetail().monthHeaders).toEqual([]);
    });
  });

  describe('bonusMaxAmountCountryDetails', () => {
    // Client Non-Billable, Junior Associate, June: 750 cedis in Ghana, 75,000 francs in Rwanda.
    const juneTrend: WorkforceTrendData = {
      piPeriodId: 'pi-1',
      piTotalHeadcount: 2,
      avgPerMonth: 2,
      largestGroup: 'Junior Associate',
      monthlyTotals: [{ periodMonth: 6, periodYear: 2026, total: 2 }],
      rows: [],
    };
    const maxAmountRow = (bonusAmount: number) => ({
      periodMonth: 6,
      periodYear: 2026,
      projectCategory: 'CLIENT_NON_BILLABLE',
      seniorityLevel: 'Junior Associate',
      headcount: 1,
      totalCapacity: 1,
      maxAmount: 100,
      bonusAmount,
    });
    const ghana: BonusCountryReport = {
      country: 'GHANA',
      grandTotal: 750,
      rows: [maxAmountRow(750)],
    };
    const rwanda: BonusCountryReport = {
      country: 'RWANDA',
      grandTotal: 75000,
      rows: [maxAmountRow(75000)],
    };
    const juneValue = (detail: { groups: { category: string; rows: { piTotal: number }[] }[] }) =>
      detail.groups.find((g) => g.category === 'CLIENT_NON_BILLABLE')?.rows[0].piTotal;

    const selectAllCountries = () => {
      mockService.bonusWorkforceTrend.set(juneTrend);
      mockService.bonusCountryReports.set([ghana, rwanda]);
      mockService.bonusExpenditureReport.set({
        piPeriodId: 'pi-1',
        country: null,
        rows: [...ghana.rows, ...rwanda.rows],
        grandTotal: 0,
        bonusFteTotal: 0,
      });
    };

    it('keeps Ghana and Rwanda amounts apart instead of adding cedis to francs', () => {
      selectAllCountries();
      const store = create();
      const [ghanaDetail, rwandaDetail] = store.bonusMaxAmountCountryDetails();
      expect(juneValue(ghanaDetail.detail)).toBe(750);
      expect(juneValue(rwandaDetail.detail)).toBe(75000);
      expect(juneValue(ghanaDetail.detail)).not.toBe(75750);
      expect(juneValue(rwandaDetail.detail)).not.toBe(75750);
    });

    it("shows what the whole row can earn, not one person's rate", () => {
      // 3 people, each able to earn 250: the row can earn 750 in total.
      const row = { ...maxAmountRow(750), headcount: 3, totalCapacity: 3, maxAmount: 250 };
      mockService.bonusWorkforceTrend.set(juneTrend);
      mockService.bonusCountryReports.set([{ country: 'GHANA', grandTotal: 750, rows: [row] }]);
      mockService.bonusExpenditureReport.set({
        piPeriodId: 'pi-1',
        country: 'GHANA',
        rows: [row],
        grandTotal: 750,
        bonusFteTotal: 3,
      });
      const store = create();

      expect(juneValue(store.bonusMaxAmountDetail())).toBe(750);
      expect(juneValue(store.bonusMaxAmountDetail())).not.toBe(250);
    });

    it('adds up to the Grand Total of its country', () => {
      selectAllCountries();
      const store = create();
      const [ghanaDetail, rwandaDetail] = store.bonusMaxAmountCountryDetails();

      expect(ghanaDetail.detail.grandTotalPiTotal).toBe(ghana.grandTotal);
      expect(rwandaDetail.detail.grandTotalPiTotal).toBe(rwanda.grandTotal);
    });

    it('the combined detail still adds both currencies, so it is only valid for a single country', () => {
      selectAllCountries();
      const store = create();
      expect(juneValue(store.bonusMaxAmountDetail())).toBe(75750);
    });

    it('labels each country with its currency', () => {
      selectAllCountries();
      const store = create();
      expect(store.bonusMaxAmountCountryDetails().map((c) => c.label)).toEqual([
        'Ghana (GHS)',
        'Rwanda (RF)',
      ]);
      expect(store.bonusMaxAmountCountryDetails().map((c) => c.country)).toEqual([
        'GHANA',
        'RWANDA',
      ]);
    });

    it('gives each country the same month columns', () => {
      selectAllCountries();
      const store = create();
      for (const c of store.bonusMaxAmountCountryDetails()) {
        expect(c.detail.monthHeaders).toEqual(['JUN']);
      }
    });

    it('shows zero for a country with no rows in a month', () => {
      selectAllCountries();
      mockService.bonusCountryReports.set([ghana, { ...rwanda, rows: [] }]);
      const store = create();
      const [, rwandaDetail] = store.bonusMaxAmountCountryDetails();
      expect(juneValue(rwandaDetail.detail)).toBe(0);
    });

    it('is empty when a single country is selected', () => {
      selectAllCountries();
      const store = create();
      store.setBonusCountry('GHANA');
      expect(store.bonusMaxAmountCountryDetails()).toEqual([]);
    });

    it('is empty when there are no per-country reports', () => {
      mockService.bonusWorkforceTrend.set(juneTrend);
      const store = create();
      expect(store.bonusMaxAmountCountryDetails()).toEqual([]);
    });

    it('is empty when there is no workforce trend yet', () => {
      mockService.bonusCountryReports.set([ghana, rwanda]);
      const store = create();
      expect(store.bonusMaxAmountCountryDetails()).toEqual([]);
    });

    it('is sent to the export so the Max Amount sheets are split by country', async () => {
      mockService.getBonusPeriodPiId.mockResolvedValue('pi-1');
      selectAllCountries();
      const store = create();
      await store.setBonusPeriod('bp-1');
      await store.onExportFormat('excel');
      const payload = mockExportService.exportAsExcel.mock.calls[0][0];
      expect(payload.maxAmountCountryDetails.map((c: { country: string }) => c.country)).toEqual([
        'GHANA',
        'RWANDA',
      ]);
    });

    it('sends no country split to the export when one country is selected', async () => {
      mockService.getBonusPeriodPiId.mockResolvedValue('pi-1');
      selectAllCountries();
      const store = create();
      store.setBonusCountry('GHANA');
      await store.setBonusPeriod('bp-1');
      await store.onExportFormat('excel');
      const payload = mockExportService.exportAsExcel.mock.calls[0][0];
      expect(payload.maxAmountCountryDetails).toEqual([]);
    });
  });

  describe('onExportFormat', () => {
    const selectBonusPeriodWithLinkedPi = async (store: ReturnType<typeof create>) => {
      mockService.getBonusPeriodPiId.mockResolvedValue('pi-1');
      await store.setBonusPeriod('bp-1');
    };

    it('does nothing when no bonus period is selected', async () => {
      expect.assertions(4);
      const store = create();
      await store.onExportFormat('excel');
      expect(mockExportService.exportAsExcel).not.toHaveBeenCalled();
      expect(mockExportService.exportAsPdf).not.toHaveBeenCalled();
      expect(mockExportService.exportAsCsv).not.toHaveBeenCalled();
      expect(store.exporting()).toBe(false);
    });

    it('does nothing when the selected Bonus Period has no linked PI', async () => {
      expect.assertions(2);
      mockService.getBonusPeriodPiId.mockResolvedValue(null);
      const store = create();
      await store.setBonusPeriod('bp-1');
      await store.onExportFormat('excel');
      expect(mockExportService.exportAsExcel).not.toHaveBeenCalled();
      expect(store.exporting()).toBe(false);
    });

    it('calls exportAsExcel and resets exporting on success', async () => {
      const store = create();
      await selectBonusPeriodWithLinkedPi(store);
      await store.onExportFormat('excel');
      expect(mockExportService.exportAsExcel).toHaveBeenCalled();
      expect(store.exporting()).toBe(false);
    });

    it('calls exportAsPdf when format is pdf', async () => {
      const store = create();
      await selectBonusPeriodWithLinkedPi(store);
      await store.onExportFormat('pdf');
      expect(mockExportService.exportAsPdf).toHaveBeenCalled();
    });

    it('calls exportAsCsv when format is csv', async () => {
      const store = create();
      await selectBonusPeriodWithLinkedPi(store);
      await store.onExportFormat('csv');
      expect(mockExportService.exportAsCsv).toHaveBeenCalled();
    });

    it('resets exporting flag even when export throws', async () => {
      mockExportService.exportAsExcel.mockRejectedValueOnce(new Error('fail'));
      const store = create();
      await selectBonusPeriodWithLinkedPi(store);
      await expect(store.onExportFormat('excel')).rejects.toThrow('fail');
      expect(store.exporting()).toBe(false);
    });

    it('exports against the selected Bonus Period for a non-Delivery-Coach role', async () => {
      mockUserService.role.set(UserRole.Admin);
      mockService.bonusPeriod.update((s) => ({ ...s, allBonusPeriods: [makeBonusPeriod()] }));
      const store = create();
      await selectBonusPeriodWithLinkedPi(store);
      await store.onExportFormat('excel');
      const payload = mockExportService.exportAsExcel.mock.calls[0][0];
      expect(payload.periodKind).toBe('BP');
      expect(payload.periodCode).toBe('BP-26.1');
    });

    it('exports against the selected PI for a Delivery Coach', async () => {
      mockUserService.role.set(UserRole.DeliveryCoach);
      mockService.pi.update((s) => ({
        ...s,
        allPiPeriods: [
          {
            id: 'pi-1',
            code: 'PI-25.1',
            startDate: '2025-01-01',
            endDate: '2025-04-30',
            status: 'ONGOING',
            createdAt: '2025-01-01',
          },
        ],
      }));
      const store = create();
      store.setBonusPiDirect('pi-1');
      await store.onExportFormat('excel');
      const payload = mockExportService.exportAsExcel.mock.calls[0][0];
      expect(payload.periodKind).toBe('PI');
      expect(payload.periodCode).toBe('PI-25.1');
    });
  });
});
