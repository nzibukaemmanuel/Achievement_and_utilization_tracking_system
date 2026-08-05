import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { BonusCalculatorPageComponent } from './individual-monthly-score-page.component';
import { BonusCalculatorService } from '@core/services/bonus-calculator/bonus-calculator.service';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { BonusScoresService } from '@core/services/bonus-scores/bonus-scores.service';
import { ToastService } from '@core/services/toast/toast.service';
import { UserService } from '@core/services/user/user.service';
import { UtilizationBonusExportService } from '@core/services/utilization-bonus/utilization-bonus-export.service';
import { BonusCalculatorStore } from '@store/bonus-calculator.store';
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
  bonusPeriods: mockBonusPeriodsFn,
  // Mirrors whichever single period a test has mocked into `bonusPeriods()` — the real
  // service's status-filtering behavior is covered by bonus-period.service.spec.ts.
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
  compute: vi.fn().mockResolvedValue(undefined),
  scores: vi.fn(() => []),
  meta: vi.fn(() => ({ totalPages: 0, totalElements: 0 })),
  loading: vi.fn(() => false),
  computing: vi.fn(() => false),
  lastComputedAt: vi.fn(() => null),
  maxPercentOfSalaryMap: vi.fn(() => new Map<string, number>()),
  earnedBonusScoreMap: vi.fn(() => new Map<string, number>()),
  earnedBonusMaxBonusMap: vi.fn(() => new Map<string, number>()),
  monthlyEarnedBonuses: vi.fn<() => unknown[]>(() => []),
  monthlyEarnedBonusesMeta: vi.fn(() => ({ totalPages: 0, totalElements: 0 })),
  monthlyLoading: vi.fn(() => false),
  selectedEmployeeMonthlyBonuses: vi.fn<() => unknown[]>(() => []),
  selectedEmployeeMonthlyLoading: vi.fn(() => false),
  loadMaxPercentOfSalaryMap: vi.fn().mockResolvedValue(undefined),
  updateMaxPercentOfSalary: vi.fn().mockResolvedValue(undefined),
  loadMonthlyEarnedBonuses: vi.fn().mockResolvedValue(undefined),
  loadSelectedEmployeeMonthlyBonuses: vi.fn().mockResolvedValue(undefined),
};

const mockBonusScoresService = {
  bonuses: vi.fn(() => []),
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

const mockRouter = { navigate: vi.fn().mockResolvedValue(true) };
const mockRoute = {
  params: of({}),
  snapshot: { queryParams: {}, params: {} },
};

// Exposes the component's protected test surface without widening to `any`.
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
  onExportClicked(): Promise<void>;
  onBonusPeriodSelect(id: string): void;
  openModal(item: IndividualMonthlyScoreItem): void;
  openBonusScoreModal(item: EarnedBonusItem): void;
};

const asTestable = (component: BonusCalculatorPageComponent) =>
  component as unknown as TestableBonusCalculatorPage;

// ngOnInit resolves the default bonus period through a multi-hop async chain
// (load -> getJustEndedBonusPeriod -> store.initialize -> reactive audit-log effect).
// A single whenStable()/detectChanges() pair isn't reliably enough to drain all of
// it, so tests that depend on the resulting default selection settle across a few cycles.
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
      { provide: Router, useValue: mockRouter },
      { provide: ActivatedRoute, useValue: mockRoute },
    ],
  });
}

// auts-tab-nav (rendered whenever isAdmin() is true) uses routerLinkActive, which subscribes to
// real router events, so any Admin-role scenario needs a real Router (provideRouter) instead of
// the plain { navigate } stub.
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
    mockBonusService.maxPercentOfSalaryMap.mockReturnValue(new Map());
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
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      const button = fixture.nativeElement.querySelector('auts-button[label="Submit Approval"]');
      expect(button).not.toBeNull();
    });

    it('finalizes caps for the selected bonus period in Computing status', async () => {
      mockUserService.role.mockReturnValue('STAFFING_TEAM');
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockComputingBonusPeriod]);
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
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      const button = fixture.nativeElement.querySelector('auts-button[label="Finalize Data"]');
      expect(button).not.toBeNull();
    });

    it('opens the finalize confirmation modal instead of finalizing directly when "Finalize Data" is clicked', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinanceReviewBonusPeriod]);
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

    it('shows the "Edit Max Salary" button when not editing', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinanceReviewBonusPeriod]);
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      const button = fixture.nativeElement.querySelector('auts-button[label="Edit Max Salary"]');
      expect(button).not.toBeNull();
    });

    it('shows the "Save" and "Cancel" buttons while editing, not "Edit Max Salary"', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinanceReviewBonusPeriod]);
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      asTestable(fixture.componentInstance).store.enterEditSalary();
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('auts-button[label="Save"]')).not.toBeNull();
      expect(fixture.nativeElement.querySelector('auts-button[label="Cancel"]')).not.toBeNull();
      expect(
        fixture.nativeElement.querySelector('auts-button[label="Edit Max Salary"]'),
      ).toBeNull();
    });

    it('does not show the finalized banner when the bonus period is not finalized', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinanceReviewBonusPeriod]);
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

    it('shows the "Edit Max Salary" button disabled once the bonus period is finalized', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinalizedBonusPeriod]);
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      const button = fixture.nativeElement.querySelector(
        'auts-button[label="Edit Max Salary"] button',
      ) as HTMLButtonElement;
      expect(button).not.toBeNull();
      expect(button.disabled).toBe(true);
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
      await asTestable(fixture.componentInstance).onExportClicked();
      expect(mockExportService.export).not.toHaveBeenCalled();
    });

    it('calls exportService.export with the selected bonus period', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinanceReviewBonusPeriod]);
      TestBed.overrideProvider(ActivatedRoute, {
        useValue: {
          params: of({ view: 'staffing' }),
          snapshot: { queryParams: { bonusPeriodId: 'bp-1' }, params: { view: 'staffing' } },
        },
      });
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      await asTestable(fixture.componentInstance).onExportClicked();
      expect(mockExportService.export).toHaveBeenCalledWith(mockFinanceReviewBonusPeriod);
    });

    it('sets exporting() to false after completion', async () => {
      mockBonusPeriodService.bonusPeriods.mockReturnValue([mockFinanceReviewBonusPeriod]);
      TestBed.overrideProvider(ActivatedRoute, {
        useValue: {
          params: of({ view: 'staffing' }),
          snapshot: { queryParams: { bonusPeriodId: 'bp-1' }, params: { view: 'staffing' } },
        },
      });
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await flushAsync(fixture);
      await asTestable(fixture.componentInstance).onExportClicked();
      expect(asTestable(fixture.componentInstance).exporting()).toBe(false);
    });
  });

  describe('ngOnInit - no bonusPeriodId in queryParams', () => {
    it('loads bonus periods when no bonusPeriodId in queryParams', async () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(mockBonusPeriodService.load).toHaveBeenCalled();
    });

    it('initialises store with null when no bonus periods exist', async () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      const initializeSpy = vi.spyOn(asTestable(fixture.componentInstance).store, 'initialize');
      fixture.detectChanges();
      await flushAsync(fixture);
      expect(initializeSpy).toHaveBeenCalledWith(null);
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

    it('does not load bonus periods a second time from the page when bonusPeriodId is in queryParams', async () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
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
});
