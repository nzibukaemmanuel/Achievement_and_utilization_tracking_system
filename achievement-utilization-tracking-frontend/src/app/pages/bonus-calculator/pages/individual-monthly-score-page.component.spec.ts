import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { BonusCalculatorPageComponent } from './individual-monthly-score-page.component';
import { BonusCalculatorService } from '@core/services/bonus-calculator/bonus-calculator.service';
import { BonusCalculationStatusService } from '@core/services/bonus-calculation-status/bonus-calculation-status.service';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { BonusScoresService } from '@core/services/bonus-scores/bonus-scores.service';
import { ToastService } from '@core/services/toast/toast.service';
import { UserService } from '@core/services/user/user.service';
import { UtilizationBonusExportService } from '@core/services/utilization-bonus/utilization-bonus-export.service';
import { SUCCESSFUL_CALCULATION } from '@core/data/bonus-calculation-status.data';
import { StaffingView } from '@core/enums/staffing-view.enum';
import { BonusCalculatorStore } from '@store/bonus-calculator.store';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import type { BonusDetailRow } from '@shared/components/add-modal/add-modal.component';
import type { IndividualMonthlyScoreItem } from '@core/types/bonus-calculator.types';
import type { EarnedBonusItem } from '@core/types/bonus-scores.types';
import type { TableGroup } from '@core/types/table.types';

const mockToast = { success: vi.fn(), error: vi.fn() };
const mockUserService = {
  role: vi.fn<() => string | null>(() => null),
  fullName: vi.fn<() => string>(() => 'Augustin'),
};
const mockExportService = { export: vi.fn().mockResolvedValue(undefined) };
// The status service asks the API; a period that was never calculated has no status.
const mockApollo = { query: vi.fn(() => of({ data: { bonusCalculationStatus: null } })) };
type MockBonusPeriod = {
  id: string;
  code: string;
  status: string;
  startDate: string;
  endDate: string;
};

const mockBonusPeriodsFn = vi.fn<() => MockBonusPeriod[]>(() => []);

const mockBonusPeriodService = {
  load: vi.fn().mockResolvedValue(undefined),
  loadIfNeeded: vi.fn(),
  bonusPeriods: mockBonusPeriodsFn,
  getJustEndedBonusPeriod: vi.fn<() => Promise<MockBonusPeriod | null>>(() =>
    Promise.resolve(mockBonusPeriodsFn()[0] ?? null),
  ),
  submitFinanceApproval: vi.fn().mockResolvedValue(undefined),
  finalizeStaffingCaps: vi.fn().mockResolvedValue(undefined),
  getFinanceApprovalLog: vi.fn().mockResolvedValue({
    id: 'audit-1',
    actor: { id: 'user-1', fullName: 'Augustin', email: 'augustin@example.com' },
    entityType: 'BONUS_PERIOD',
    entityId: 'bp-3',
    action: 'APPROVE',
    beforeState: null,
    afterState: null,
    stateDiff: null,
    performedAt: '2026-07-29T10:00:00Z',
  }),
};
const mockBonusService = {
  load: vi.fn().mockResolvedValue(undefined),
  loadAll: vi.fn().mockResolvedValue(undefined),
  compute: vi.fn().mockResolvedValue(undefined),
  skips: vi.fn(() => []),
  skipCount: vi.fn(() => 0),
  skipTotal: vi.fn(() => 0),
  loadSkips: vi.fn().mockResolvedValue(undefined),
  scores: vi.fn(() => []),
  meta: vi.fn(() => ({ totalPages: 0, totalElements: 0 })),
  loading: vi.fn(() => false),
  computing: vi.fn(() => false),
  lastComputedAt: vi.fn(() => null),
  earnedBonusScoreMap: vi.fn(() => new Map<string, number>()),
  earnedBonusMaxBonusMap: vi.fn(() => new Map<string, number>()),
  monthlyEarnedBonuses: vi.fn<() => unknown[]>(() => []),
  monthlyEarnedBonusesMeta: vi.fn(() => ({ totalPages: 0, totalElements: 0 })),
  monthlyLoading: vi.fn(() => false),
  selectedEmployeeMonthlyBonuses: vi.fn<() => unknown[]>(() => []),
  selectedEmployeeMonthlyLoading: vi.fn(() => false),
  loadEarnedBonusMaps: vi.fn().mockResolvedValue(undefined),
  loadMonthlyEarnedBonuses: vi.fn().mockResolvedValue(undefined),
  loadSelectedEmployeeMonthlyBonuses: vi.fn().mockResolvedValue(undefined),
};

const mockBonusScoresService = {
  bonuses: vi.fn<() => EarnedBonusItem[]>(() => []),
  bonusesLoading: vi.fn(() => false),
  bonusesMeta: vi.fn(() => ({ totalPages: 0, totalElements: 0 })),
  projectMap: vi.fn(() => new Map<string, string>()),
  seniorityMap: vi.fn(() => new Map<string, string>()),
  loadEarnedBonuses: vi.fn().mockResolvedValue(undefined),
  loadEnrichmentData: vi.fn().mockResolvedValue(undefined),
};

const mockFinanceReviewBonusPeriod: MockBonusPeriod = {
  id: 'bp-1',
  code: 'BP-1',
  status: 'FINANCE_REVIEW',
  startDate: '2026-01-01',
  endDate: '2026-03-31',
};

const mockComputingBonusPeriod: MockBonusPeriod = {
  id: 'bp-2',
  code: 'BP-2',
  status: 'COMPUTING',
  startDate: '2026-04-01',
  endDate: '2026-06-30',
};

const mockFinalizedBonusPeriod: MockBonusPeriod = {
  id: 'bp-3',
  code: 'BP-3',
  status: 'FINALIZED',
  startDate: '2026-01-01',
  endDate: '2026-03-31',
};

/** A route that opens the given bonus period, as a link or reload with the period in the URL does. */
const routeForPeriod = (bonusPeriodId: string) => ({
  useValue: {
    params: of({ view: 'staffing' }),
    snapshot: { queryParams: { bonusPeriodId }, params: { view: 'staffing' } },
  },
});

const mockRouter = { navigate: vi.fn().mockResolvedValue(true) };
const mockRoute = {
  params: of({}),
  snapshot: { queryParams: {}, params: {} },
};

type TestableBonusCalculatorPage = {
  store: InstanceType<typeof BonusCalculatorStore>;
  isFinance(): boolean;
  isAdmin(): boolean;
  tableTitle(): string;
  lastCalculatedLabel(): string;
  tableGroups(): TableGroup<IndividualMonthlyScoreItem>[];
  bonusSeniorityLabel(): string;
  bonusRows(): BonusDetailRow[];
  exporting(): boolean;
  onExportClicked(format: 'excel' | 'pdf'): Promise<void>;
  exportMenuOpen(): boolean;
  exportFormats: readonly { label: string; format: string }[];
  toggleExportMenu(): void;
  closeExportMenu(event: Event): void;
  onBonusPeriodSelect(id: string): void;
  openModal(item: IndividualMonthlyScoreItem): void;
  openBonusScoreModal(item: EarnedBonusItem): void;
  isBonusScoresView(): boolean;
};

const asTestable = (component: BonusCalculatorPageComponent) =>
  component as unknown as TestableBonusCalculatorPage;

async function flushAsync(fixture: ComponentFixture<BonusCalculatorPageComponent>): Promise<void> {
  for (let i = 0; i < 4; i++) {
    await fixture.whenStable();
    fixture.detectChanges();
  }
}

function configureModule() {
  TestBed.configureTestingModule({
    imports: [BonusCalculatorPageComponent],
    providers: [
      { provide: ToastService, useValue: mockToast },
      { provide: BonusPeriodService, useValue: mockBonusPeriodService },
      { provide: BonusCalculatorService, useValue: mockBonusService },
      { provide: BonusScoresService, useValue: mockBonusScoresService },
      { provide: UserService, useValue: mockUserService },
      { provide: UtilizationBonusExportService, useValue: mockExportService },
      { provide: Apollo, useValue: mockApollo },
      { provide: Router, useValue: mockRouter },
      { provide: ActivatedRoute, useValue: mockRoute },
    ],
  });
}

function configureModuleWithRealRouter(routeOverride: typeof mockRoute = mockRoute) {
  TestBed.configureTestingModule({
    imports: [BonusCalculatorPageComponent],
    providers: [
      { provide: ToastService, useValue: mockToast },
      { provide: BonusPeriodService, useValue: mockBonusPeriodService },
      { provide: BonusCalculatorService, useValue: mockBonusService },
      { provide: BonusScoresService, useValue: mockBonusScoresService },
      { provide: UserService, useValue: mockUserService },
      { provide: UtilizationBonusExportService, useValue: mockExportService },
      { provide: Apollo, useValue: mockApollo },
      provideRouter([]),
      { provide: ActivatedRoute, useValue: routeOverride },
    ],
  });
}

describe('BonusCalculatorPageComponent', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUserService.role.mockReturnValue(null);
    mockBonusPeriodService.bonusPeriods.mockReturnValue([]);
    mockBonusService.scores.mockReturnValue([]);
    mockBonusService.earnedBonusScoreMap.mockReturnValue(new Map());
    mockBonusService.earnedBonusMaxBonusMap.mockReturnValue(new Map());
    mockBonusService.monthlyEarnedBonuses.mockReturnValue([]);
    mockBonusScoresService.bonuses.mockReturnValue([]);
    mockBonusScoresService.projectMap.mockReturnValue(new Map());
    mockBonusScoresService.seniorityMap.mockReturnValue(new Map());
    configureModule();
  });

  it('renders the page heading', () => {
    const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Bonus Calculation');
  });

  it('creates the component', () => {
    const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('shows the "Calculate Monthly Scores" button for a non-Finance user', () => {
    const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector(
      'auts-button[label="Calculate Monthly Scores"]',
    );
    expect(button).not.toBeNull();
  });

  describe('bonus period status badge', () => {
    it('does not show a status badge when no bonus period is selected', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      const badge = fixture.nativeElement.querySelector('[tableTitleBadge]');
      expect(badge).toBeNull();
    });

    it('shows the bonus period status badge beside the table title', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinanceReviewBonusPeriod]);
      TestBed.overrideProvider(ActivatedRoute, routeForPeriod('bp-1'));
      mockBonusService.monthlyEarnedBonuses.mockReturnValue([
        {
          id: 'meb-1',
          employee: { id: 'emp-1', fullName: 'Alice', country: 'GHANA' },
          periodMonth: 1,
          periodYear: 2026,
          score: 80,
          amount: 1000,
          maxBonus: 2000,
          seniorityLevel: 'SA',
        },
      ]);
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      const badge = fixture.nativeElement.querySelector('[tableTitleBadge]');
      expect(badge?.textContent?.trim()).toBe('Finance Review');

      const titleRow = fixture.nativeElement.querySelector('h2')?.parentElement;
      expect(titleRow?.contains(badge)).toBe(true);
    });
  });

  describe('isFinance', () => {
    it('is false when role is not Finance and not Admin-on-Finance-tab', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      expect(asTestable(fixture.componentInstance).isFinance()).toBe(false);
    });

    it('is true when role is Finance', () => {
      mockUserService.role.mockReturnValue('FINANCE');
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      expect(asTestable(fixture.componentInstance).isFinance()).toBe(true);
    });

    it('is false for an Admin on the staffing tab', () => {
      mockUserService.role.mockReturnValue('ADMIN');
      TestBed.resetTestingModule();
      configureModuleWithRealRouter();
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      expect(asTestable(fixture.componentInstance).isFinance()).toBe(false);
    });

    it('is true for an Admin on the finance tab', () => {
      mockUserService.role.mockReturnValue('ADMIN');
      TestBed.resetTestingModule();
      configureModuleWithRealRouter({
        params: of({ view: 'finance' }),
        snapshot: { queryParams: {}, params: { view: 'finance' } },
      });
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      expect(asTestable(fixture.componentInstance).isFinance()).toBe(true);
    });
  });

  describe('admin view tabs', () => {
    it('isAdmin is false when role is null', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      expect(asTestable(fixture.componentInstance).isAdmin()).toBe(false);
    });

    it('hides the tab-nav when isAdmin() is false', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('auts-tab-nav')).toBeNull();
    });

    it('shows the tab-nav when isAdmin() is true', () => {
      mockUserService.role.mockReturnValue('ADMIN');
      TestBed.resetTestingModule();
      configureModuleWithRealRouter();
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('auts-tab-nav')).toBeTruthy();
    });
  });

  describe('for a Staffing (non-Finance) user', () => {
    it('does not show the "Submit Approval" button when no bonus period is Computing', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      const button = fixture.nativeElement.querySelector('auts-button[label="Submit Approval"]');
      expect(button).toBeNull();
    });

    it('shows the "Submit Approval" button when the selected bonus period is Computing', async () => {
      mockUserService.role.mockReturnValue('STAFFING_TEAM');
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockComputingBonusPeriod]);
      TestBed.overrideProvider(ActivatedRoute, routeForPeriod('bp-2'));
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      const button = fixture.nativeElement.querySelector('auts-button[label="Submit Approval"]');
      expect(button).not.toBeNull();
    });

    it('finalizes caps for the selected bonus period in Computing status', async () => {
      mockUserService.role.mockReturnValue('STAFFING_TEAM');
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockComputingBonusPeriod]);
      TestBed.overrideProvider(ActivatedRoute, routeForPeriod('bp-2'));
      mockBonusService.meta.mockReturnValue({ totalPages: 1, totalElements: 1 });
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      await asTestable(fixture.componentInstance).store.finalizeCaps();
      expect(mockBonusPeriodService.finalizeStaffingCaps).toHaveBeenCalledWith('bp-2');
    });

    it('opens the finalize caps confirmation modal instead of submitting directly when "Submit Approval" is clicked', async () => {
      mockUserService.role.mockReturnValue('STAFFING_TEAM');
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockComputingBonusPeriod]);
      TestBed.overrideProvider(ActivatedRoute, routeForPeriod('bp-2'));
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      const button = fixture.nativeElement.querySelector(
        'auts-button[label="Submit Approval"] button',
      ) as HTMLButtonElement;
      button.click();
      fixture.detectChanges();
      expect(mockBonusPeriodService.finalizeStaffingCaps).not.toHaveBeenCalled();
      expect(fixture.nativeElement.querySelector('auts-confirmation-modal')).not.toBeNull();
    });

    it('finalizes caps when the finalize caps confirmation modal is confirmed', async () => {
      mockUserService.role.mockReturnValue('STAFFING_TEAM');
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockComputingBonusPeriod]);
      TestBed.overrideProvider(ActivatedRoute, routeForPeriod('bp-2'));
      mockBonusService.meta.mockReturnValue({ totalPages: 1, totalElements: 1 });
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      asTestable(fixture.componentInstance).store.openFinalizeCapsConfirm();
      fixture.detectChanges();
      await asTestable(fixture.componentInstance).store.finalizeCaps();
      expect(mockBonusPeriodService.finalizeStaffingCaps).toHaveBeenCalledWith('bp-2');
    });

    it('closes the finalize caps confirmation modal without submitting when cancelled', async () => {
      mockUserService.role.mockReturnValue('STAFFING_TEAM');
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockComputingBonusPeriod]);
      TestBed.overrideProvider(ActivatedRoute, routeForPeriod('bp-2'));
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      asTestable(fixture.componentInstance).store.openFinalizeCapsConfirm();
      fixture.detectChanges();
      asTestable(fixture.componentInstance).store.cancelFinalizeCapsConfirm();
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('auts-confirmation-modal')).toBeNull();
      expect(mockBonusPeriodService.finalizeStaffingCaps).not.toHaveBeenCalled();
    });

    it('does not show the "Edit Salary" button', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      const button = fixture.nativeElement.querySelector('auts-button[label="Edit Salary"]');
      expect(button).toBeNull();
    });

    it('does not show the "Export Monthly Bonus" button', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      const button = fixture.nativeElement.querySelector(
        'auts-button[label="Export Monthly Bonus"]',
      );
      expect(button).toBeNull();
    });
  });

  describe('for a Finance user', () => {
    beforeEach(() => {
      mockUserService.role.mockReturnValue('FINANCE');
    });

    it('does not show the "Calculate Monthly Scores" button', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      const button = fixture.nativeElement.querySelector(
        'auts-button[label="Calculate Monthly Scores"]',
      );
      expect(button).toBeNull();
    });

    it('shows the "Export Monthly Bonus" button instead', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      const button = fixture.nativeElement.querySelector(
        'auts-button[label="Export Monthly Bonus"]',
      );
      expect(button).not.toBeNull();
    });

    it('disables the "Export Monthly Bonus" button when the bonus period is not finalized', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinanceReviewBonusPeriod]);
      TestBed.overrideProvider(ActivatedRoute, routeForPeriod('bp-1'));
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      const button = fixture.nativeElement.querySelector(
        'auts-button[label="Export Monthly Bonus"] button',
      ) as HTMLButtonElement;
      expect(button.disabled).toBe(true);
    });

    it('enables the "Export Monthly Bonus" button once the bonus period is finalized', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinalizedBonusPeriod]);
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      const button = fixture.nativeElement.querySelector(
        'auts-button[label="Export Monthly Bonus"] button',
      ) as HTMLButtonElement;
      expect(button.disabled).toBe(false);
    });

    it('does not show the "Finalize Data" button when no bonus period is in Finance Review', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      const button = fixture.nativeElement.querySelector('auts-button[label="Finalize Data"]');
      expect(button).toBeNull();
    });

    it('shows the "Finalize Data" button when the selected bonus period is in Finance Review', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinanceReviewBonusPeriod]);
      TestBed.overrideProvider(ActivatedRoute, routeForPeriod('bp-1'));
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      const button = fixture.nativeElement.querySelector('auts-button[label="Finalize Data"]');
      expect(button).not.toBeNull();
    });

    it('opens the finalize confirmation modal instead of finalizing directly when "Finalize Data" is clicked', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinanceReviewBonusPeriod]);
      TestBed.overrideProvider(ActivatedRoute, routeForPeriod('bp-1'));
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      const button = fixture.nativeElement.querySelector(
        'auts-button[label="Finalize Data"] button',
      ) as HTMLButtonElement;
      button.click();
      fixture.detectChanges();
      expect(mockBonusPeriodService.submitFinanceApproval).not.toHaveBeenCalled();
      expect(fixture.nativeElement.querySelector('auts-confirmation-modal')).not.toBeNull();
    });

    it('submits finance approval when the finalize confirmation modal is confirmed', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinanceReviewBonusPeriod]);
      TestBed.overrideProvider(ActivatedRoute, routeForPeriod('bp-1'));
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      asTestable(fixture.componentInstance).store.openFinalizeBonusPeriodConfirm();
      fixture.detectChanges();
      await asTestable(fixture.componentInstance).store.finalizeBonusPeriod();
      expect(mockBonusPeriodService.submitFinanceApproval).toHaveBeenCalledWith('bp-1');
    });

    it('closes the finalize confirmation modal without finalizing when cancelled', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinanceReviewBonusPeriod]);
      TestBed.overrideProvider(ActivatedRoute, routeForPeriod('bp-1'));
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await fixture.whenStable();
      asTestable(fixture.componentInstance).store.openFinalizeBonusPeriodConfirm();
      fixture.detectChanges();
      asTestable(fixture.componentInstance).store.cancelFinalizeBonusPeriodConfirm();
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('auts-confirmation-modal')).toBeNull();
      expect(mockBonusPeriodService.submitFinanceApproval).not.toHaveBeenCalled();
    });

    it('does not show the finalized banner when the bonus period is not finalized', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinanceReviewBonusPeriod]);
      TestBed.overrideProvider(ActivatedRoute, routeForPeriod('bp-1'));
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      expect(fixture.nativeElement.textContent).not.toContain('Bonus data finalized');
    });

    it('shows the finalized banner with the bonus period code, finalizer, and date', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinalizedBonusPeriod]);
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      const text = fixture.nativeElement.textContent as string;
      expect(text).toContain('Bonus data finalized for BP‑3');
      expect(text).toContain('Finalized by Augustin');
    });

    it('shows the "Finalize Data" button disabled once the bonus period is finalized', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinalizedBonusPeriod]);
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      const button = fixture.nativeElement.querySelector(
        'auts-button[label="Finalize Data"] button',
      ) as HTMLButtonElement;
      expect(button).not.toBeNull();
      expect(button.disabled).toBe(true);
    });
  });

  describe('onExportClicked()', () => {
    it('does nothing when bonusPeriodId is null', async () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await asTestable(fixture.componentInstance).onExportClicked('excel');
      expect(mockExportService.export).not.toHaveBeenCalled();
    });

    it('calls exportService.export with the selected bonus period', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinanceReviewBonusPeriod]);
      TestBed.overrideProvider(ActivatedRoute, routeForPeriod('bp-1'));
      TestBed.overrideProvider(ActivatedRoute, {
        useValue: {
          params: of({ view: 'staffing' }),
          snapshot: { queryParams: { bonusPeriodId: 'bp-1' }, params: { view: 'staffing' } },
        },
      });
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      await asTestable(fixture.componentInstance).onExportClicked('excel');
      expect(mockExportService.export).toHaveBeenCalledWith(
        mockFinanceReviewBonusPeriod,
        'excel',
        null,
        null,
      );
    });

    it('passes a warning to the payroll download when results are outdated', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinanceReviewBonusPeriod]);
      TestBed.overrideProvider(ActivatedRoute, routeForPeriod('bp-1'));
      TestBed.overrideProvider(ActivatedRoute, {
        useValue: {
          params: of({ view: 'staffing' }),
          snapshot: { queryParams: { bonusPeriodId: 'bp-1' }, params: { view: 'staffing' } },
        },
      });
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      TestBed.inject(BonusCalculationStatusService).status.set({
        ...SUCCESSFUL_CALCULATION,
        noNewUpdate: true,
      });
      await asTestable(fixture.componentInstance).onExportClicked('excel');
      expect(mockExportService.export).toHaveBeenCalledWith(
        mockFinanceReviewBonusPeriod,
        'excel',
        expect.stringContaining('may be outdated'),
        null,
      );
    });

    it('passes the selected country filter to the export service', async () => {
      mockUserService.role.mockReturnValue('FINANCE');
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinanceReviewBonusPeriod]);
      TestBed.overrideProvider(ActivatedRoute, routeForPeriod('bp-1'));
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      await asTestable(fixture.componentInstance).store.setCountryFilter('Ghana');
      await asTestable(fixture.componentInstance).onExportClicked('excel');

      expect(mockExportService.export).toHaveBeenCalledWith(
        mockFinanceReviewBonusPeriod,
        'excel',
        null,
        'Ghana',
      );
    });

    it('sets exporting() to false after completion', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinanceReviewBonusPeriod]);
      TestBed.overrideProvider(ActivatedRoute, routeForPeriod('bp-1'));
      TestBed.overrideProvider(ActivatedRoute, {
        useValue: {
          params: of({ view: 'staffing' }),
          snapshot: { queryParams: { bonusPeriodId: 'bp-1' }, params: { view: 'staffing' } },
        },
      });
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      await asTestable(fixture.componentInstance).onExportClicked('excel');
      expect(asTestable(fixture.componentInstance).exporting()).toBe(false);
    });
  });

  describe('export format menu', () => {
    const periodRoute = {
      useValue: {
        params: of({ view: 'staffing' }),
        snapshot: { queryParams: { bonusPeriodId: 'bp-1' }, params: { view: 'staffing' } },
      },
    };
    it('offers Excel and PDF', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      expect(asTestable(fixture.componentInstance).exportFormats.map((f) => f.format)).toEqual([
        'excel',
        'pdf',
      ]);
    });
    it('toggles the menu open and closed', () => {
      const comp = asTestable(
        TestBed.createComponent(BonusCalculatorPageComponent).componentInstance,
      );
      comp.toggleExportMenu();
      expect(comp.exportMenuOpen()).toBe(true);
      comp.toggleExportMenu();
      expect(comp.exportMenuOpen()).toBe(false);
    });
    it('closes on a click outside the menu but not inside it', () => {
      const comp = asTestable(
        TestBed.createComponent(BonusCalculatorPageComponent).componentInstance,
      );
      comp.toggleExportMenu();
      const inside = document.createElement('div');
      inside.setAttribute('data-export-dropdown', '');
      const child = document.createElement('span');
      inside.appendChild(child);
      comp.closeExportMenu({ target: child } as unknown as Event);
      expect(comp.exportMenuOpen()).toBe(true);
      comp.closeExportMenu({ target: document.body } as unknown as Event);
      expect(comp.exportMenuOpen()).toBe(false);
    });
    it('exports as PDF and closes the menu', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinanceReviewBonusPeriod]);
      TestBed.overrideProvider(ActivatedRoute, routeForPeriod('bp-1'));
      TestBed.overrideProvider(ActivatedRoute, periodRoute);
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      const comp = asTestable(fixture.componentInstance);
      comp.toggleExportMenu();
      await comp.onExportClicked('pdf');
      expect(mockExportService.export).toHaveBeenCalledWith(
        mockFinanceReviewBonusPeriod,
        'pdf',
        null,
        null,
      );
      expect(comp.exportMenuOpen()).toBe(false);
    });
  });
  describe('ngOnInit - no bonusPeriodId in queryParams', () => {
    it('loads bonus periods when no bonusPeriodId in queryParams', async () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(mockBonusPeriodService.loadIfNeeded).toHaveBeenCalled();
    });

    const openOnLoad = async (periods: MockBonusPeriod[]) => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue(periods);
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      const store = asTestable(fixture.componentInstance).store;
      const initialize = vi.spyOn(store, 'initialize').mockResolvedValue(undefined);
      const withoutPeriod = vi.spyOn(store, 'initializeWithoutPeriod').mockResolvedValue(undefined);
      const select = vi.spyOn(store, 'selectBonusPeriod').mockResolvedValue(undefined);
      fixture.detectChanges();
      await flushAsync(fixture);
      return { initialize, withoutPeriod, select };
    };

    it('shows the empty state instead of loading anything when there are no bonus periods', async () => {
      const { initialize, withoutPeriod } = await openOnLoad([]);
      expect(withoutPeriod).toHaveBeenCalled();
      expect(initialize).not.toHaveBeenCalled();
    });

    it('opens the last finalized bonus period by default', async () => {
      const { initialize, withoutPeriod } = await openOnLoad([
        mockFinanceReviewBonusPeriod,
        mockComputingBonusPeriod,
        mockFinalizedBonusPeriod,
      ]);
      expect(initialize).toHaveBeenCalledWith('bp-3');
      expect(withoutPeriod).not.toHaveBeenCalled();
    });

    it('does not default to a period that is still computing or in review', async () => {
      const { initialize, withoutPeriod } = await openOnLoad([
        mockFinanceReviewBonusPeriod,
        mockComputingBonusPeriod,
      ]);
      expect(initialize).not.toHaveBeenCalled();
      expect(withoutPeriod).toHaveBeenCalled();
    });

    it('stays on the finalized period even when it has no rows, instead of showing every period', async () => {
      const { initialize, select } = await openOnLoad([mockFinalizedBonusPeriod]);
      expect(initialize).toHaveBeenCalledWith('bp-3');
      expect(select).not.toHaveBeenCalled();
    });
  });

  describe('ngOnInit - bonusPeriodId in queryParams', () => {
    beforeEach(() => {
      TestBed.overrideProvider(ActivatedRoute, {
        useValue: {
          params: of({}),
          snapshot: { queryParams: { bonusPeriodId: 'bp-123' }, params: {} },
        },
      });
    });

    it('initialises store directly with the bonusPeriodId from queryParams', async () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      vi.spyOn(asTestable(fixture.componentInstance).store, 'initialize').mockResolvedValue(
        undefined,
      );
      fixture.detectChanges();
      await fixture.whenStable();
      expect(asTestable(fixture.componentInstance).store.initialize).toHaveBeenCalledWith('bp-123');
    });

    it('restores filters and pagination from the URL', async () => {
      TestBed.overrideProvider(ActivatedRoute, {
        useValue: {
          params: of({}),
          snapshot: {
            queryParams: {
              bonusPeriodId: 'bp-123',
              search: 'Ama',
              month: '3',
              page: '2',
              pageSize: '25',
            },
            params: {},
          },
        },
      });
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      vi.spyOn(
        asTestable(fixture.componentInstance).store,
        'initializeWithFilters',
      ).mockResolvedValue(undefined);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(
        asTestable(fixture.componentInstance).store.initializeWithFilters,
      ).toHaveBeenCalledWith('bp-123', {
        employeeSearch: 'Ama',
        selectedMonth: '3',
        currentPage: 2,
        pageSize: 25,
      });
    });

    it('writes the selections back to the URL without adding history entries', async () => {
      mockRouter.navigate.mockClear();
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      const store = asTestable(fixture.componentInstance).store;
      vi.spyOn(store, 'initialize').mockResolvedValue(undefined);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(mockRouter.navigate).toHaveBeenCalledWith(
        [],
        expect.objectContaining({
          replaceUrl: true,
          queryParamsHandling: 'merge',
          queryParams: expect.objectContaining({ page: null, pageSize: null }),
        }),
      );
    });

    it('does not load bonus periods a second time from the page when bonusPeriodId is in queryParams', async () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      vi.spyOn(asTestable(fixture.componentInstance).store, 'initialize').mockResolvedValue(
        undefined,
      );
      fixture.detectChanges();
      await fixture.whenStable();
      expect(mockBonusPeriodService.loadIfNeeded).toHaveBeenCalledTimes(1);
    });
  });

  describe('computed properties', () => {
    it('tableTitle is empty string when no bonus period selected', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      expect(asTestable(fixture.componentInstance).tableTitle()).toBe('');
    });

    it('lastCalculatedLabel is empty string when lastComputedAt is null', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      expect(asTestable(fixture.componentInstance).lastCalculatedLabel()).toBe('');
    });

    it('tableGroups is empty array when store has no scores', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      expect(asTestable(fixture.componentInstance).tableGroups()).toEqual([]);
    });

    it('bonusSeniorityLabel is empty string when no employee selected', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      expect(asTestable(fixture.componentInstance).bonusSeniorityLabel()).toBe('');
    });

    it('bonusRows is empty array when store has no monthly earned bonuses', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      expect(asTestable(fixture.componentInstance).bonusRows()).toEqual([]);
    });
  });

  describe('onBonusPeriodSelect()', () => {
    it('calls store.selectBonusPeriod with the given id', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      const c = asTestable(fixture.componentInstance);
      vi.spyOn(c.store, 'selectBonusPeriod').mockResolvedValue(undefined);
      c.onBonusPeriodSelect('bp-42');
      expect(c.store.selectBonusPeriod).toHaveBeenCalledWith('bp-42');
    });

    it('navigates to update queryParams when id is non-empty', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      const c = asTestable(fixture.componentInstance);
      vi.spyOn(c.store, 'selectBonusPeriod').mockResolvedValue(undefined);
      c.onBonusPeriodSelect('bp-42');
      expect(mockRouter.navigate).toHaveBeenCalledWith(
        [],
        expect.objectContaining({ queryParams: { bonusPeriodId: 'bp-42' } }),
      );
    });

    it('clears bonusPeriodId queryParam when id is empty', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      const c = asTestable(fixture.componentInstance);
      vi.spyOn(c.store, 'selectBonusPeriod').mockResolvedValue(undefined);
      c.onBonusPeriodSelect('');
      expect(mockRouter.navigate).toHaveBeenCalledWith(
        [],
        expect.objectContaining({ queryParams: {} }),
      );
    });
  });

  describe('openModal()', () => {
    it('does nothing for a non-Finance user', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      const c = asTestable(fixture.componentInstance);
      vi.spyOn(c.store, 'selectEmployee').mockResolvedValue(undefined);
      const item = {
        employee: { id: 'emp-1', fullName: 'Alice' },
      } as unknown as IndividualMonthlyScoreItem;
      c.openModal(item);
      expect(c.store.selectEmployee).not.toHaveBeenCalled();
    });

    it('calls store.selectEmployee for a Finance user', () => {
      mockUserService.role.mockReturnValue('FINANCE');
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      const c = asTestable(fixture.componentInstance);
      vi.spyOn(c.store, 'selectEmployee').mockResolvedValue(undefined);
      const item = {
        employee: { id: 'emp-1', fullName: 'Alice' },
      } as unknown as IndividualMonthlyScoreItem;
      c.openModal(item);
      expect(c.store.selectEmployee).toHaveBeenCalledWith(item);
    });
  });

  describe('openBonusScoreModal()', () => {
    it('calls store.selectBonusScoreEmployee with the given item', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      const c = asTestable(fixture.componentInstance);
      vi.spyOn(c.store, 'selectBonusScoreEmployee').mockResolvedValue(undefined);
      const item = {
        employee: { id: 'emp-1', fullName: 'Alice' },
        score: 80,
      } as unknown as EarnedBonusItem;
      c.openBonusScoreModal(item);
      expect(c.store.selectBonusScoreEmployee).toHaveBeenCalledWith(item);
    });
  });

  describe('skipped rows', () => {
    afterEach(() => {
      mockBonusService.skipCount.mockReturnValue(0);
      mockBonusService.skipTotal.mockReturnValue(0);
    });

    const viewSkippedButton = (fixture: ComponentFixture<BonusCalculatorPageComponent>) =>
      fixture.debugElement
        .queryAll(By.directive(ButtonComponent))
        .map((d) => d.componentInstance as ButtonComponent)
        .find((button) => button.label().startsWith('View skipped'));

    it('shows no View skipped button when nothing was skipped', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinanceReviewBonusPeriod]);
      TestBed.overrideProvider(ActivatedRoute, routeForPeriod('bp-1'));
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);

      expect(viewSkippedButton(fixture)).toBeUndefined();
    });

    it('links View skipped to the skipped rows page of the period', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinanceReviewBonusPeriod]);
      TestBed.overrideProvider(ActivatedRoute, routeForPeriod('bp-1'));
      mockBonusService.skipCount.mockReturnValue(3);
      mockBonusService.skipTotal.mockReturnValue(3);
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);

      const button = viewSkippedButton(fixture);
      expect(button?.label()).toBe('View skipped (3 skipped records)');
      expect(button?.link()).toBe('/bonus-calculator/skipped/bp-1');
    });

    it('shows both the skipped records and the grouped rows on the View skipped button', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinanceReviewBonusPeriod]);
      TestBed.overrideProvider(ActivatedRoute, routeForPeriod('bp-1'));
      mockBonusService.skipCount.mockReturnValue(121);
      mockBonusService.skipTotal.mockReturnValue(209);
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);

      expect(viewSkippedButton(fixture)?.label()).toBe(
        'View skipped (209 skipped records (121 grouped rows))',
      );
    });

    it('sends the view and filters on screen along, so Back can restore them', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinanceReviewBonusPeriod]);
      TestBed.overrideProvider(ActivatedRoute, routeForPeriod('bp-1'));
      mockBonusService.skipCount.mockReturnValue(3);
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      const store = fixture.debugElement.injector.get(BonusCalculatorStore);
      await store.setStaffingView(StaffingView.BonusScores);
      store.setEmployeeSearch('linda');
      await flushAsync(fixture);

      expect(fixture.componentInstance['skippedRowsReturnQuery']()).toEqual({
        bonusPeriodId: 'bp-1',
        staffingView: StaffingView.BonusScores,
        search: 'linda',
      });
    });

    it('no longer lists the skipped rows in a modal on this page', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinanceReviewBonusPeriod]);
      TestBed.overrideProvider(ActivatedRoute, routeForPeriod('bp-1'));
      mockBonusService.skipCount.mockReturnValue(3);
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);

      expect(fixture.nativeElement.textContent).not.toContain('Skipped from the calculation');
    });
  });

  describe('Bonus Scores export', () => {
    const oneBonus = {
      id: 'b-1',
      employee: { id: 'emp-1', fullName: 'Jane Doe', country: 'GHANA' },
      score: 85,
      amount: 100,
      maxBonus: 200,
    };
    const exportButton = (root: HTMLElement) =>
      root.querySelector<HTMLButtonElement>('[data-export-dropdown] button');
    const menuLabels = (root: HTMLElement) =>
      Array.from(root.querySelectorAll<HTMLElement>('[data-export-dropdown] button'))
        .slice(1)
        .map((b) => b.textContent?.trim() ?? '');

    const open = async (view: StaffingView | null) => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      if (view) await asTestable(fixture.componentInstance).store.setStaffingView(view);
      await flushAsync(fixture);
      return fixture;
    };

    beforeEach(() => {
      mockBonusScoresService.bonuses.mockReturnValue([oneBonus]);
      mockBonusScoresService.bonusesLoading.mockReturnValue(false);
    });

    afterEach(() => mockBonusScoresService.bonuses.mockReturnValue([]));

    it('shows an Export button beside the view dropdown on the Bonus Scores view', async () => {
      const fixture = await open(StaffingView.BonusScores);
      expect(exportButton(fixture.nativeElement)?.textContent).toContain('Export');
    });

    it('does not show it on the other staffing views', async () => {
      const fixture = await open(StaffingView.Bonuses);
      expect(exportButton(fixture.nativeElement)).toBeNull();
      await asTestable(fixture.componentInstance).store.setStaffingView(StaffingView.Scores);
      await flushAsync(fixture);
      expect(exportButton(fixture.nativeElement)).toBeNull();
    });

    it('is disabled when there are no bonus scores', async () => {
      mockBonusScoresService.bonuses.mockReturnValue([]);
      const fixture = await open(StaffingView.BonusScores);
      expect(exportButton(fixture.nativeElement)?.disabled).toBe(true);
    });

    it('is enabled when there are bonus scores', async () => {
      const fixture = await open(StaffingView.BonusScores);
      expect(exportButton(fixture.nativeElement)?.disabled).toBe(false);
    });

    it('offers Excel and PDF when clicked', async () => {
      const fixture = await open(StaffingView.BonusScores);
      expect(menuLabels(fixture.nativeElement)).toEqual([]);
      exportButton(fixture.nativeElement)?.click();
      fixture.detectChanges();
      expect(menuLabels(fixture.nativeElement)).toEqual(['Excel (.xlsx)', 'PDF (.pdf)']);
    });

    it('exports in the chosen format and closes the menu', async () => {
      const fixture = await open(StaffingView.BonusScores);
      const exportBonusScores = vi
        .spyOn(asTestable(fixture.componentInstance).store, 'exportBonusScores')
        .mockResolvedValue(undefined);
      exportButton(fixture.nativeElement)?.click();
      fixture.detectChanges();
      fixture.nativeElement.querySelectorAll('[data-export-dropdown] button')[2].click();
      fixture.detectChanges();
      expect(exportBonusScores).toHaveBeenCalledWith('pdf');
      expect(menuLabels(fixture.nativeElement)).toEqual([]);
    });

    it('is not offered on the finance view, which has its own export', async () => {
      mockUserService.role.mockReturnValue('FINANCE');
      const fixture = await open(null);
      expect(asTestable(fixture.componentInstance).isBonusScoresView()).toBe(false);
    });
  });
});
