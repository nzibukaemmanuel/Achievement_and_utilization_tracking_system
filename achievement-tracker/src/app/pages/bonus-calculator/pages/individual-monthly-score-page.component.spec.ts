import { vi } from 'vitest';

// Prevent exceljs / file-saver from loading into the shared module registry.
// With isolate:false (Angular vitest builder default), an unguarded import of the real
// service module would resolve those heavy libraries before the export-service spec can
// vi.mock() them, causing all its tests to silently receive un-mocked implementations.
vi.mock('@core/services/utilization-bonus/utilization-bonus-export.service', () => ({
  UtilizationBonusExportService: class UtilizationBonusExportService {},
}));

import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { BonusCalculatorPageComponent } from './individual-monthly-score-page.component';
import { BonusCalculatorService } from '@core/services/bonus-calculator/bonus-calculator.service';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { ToastService } from '@core/services/toast/toast.service';
import { UserService } from '@core/services/user/user.service';
import { UtilizationBonusExportService } from '@core/services/utilization-bonus/utilization-bonus-export.service';

const mockApollo = {
  query: vi.fn().mockReturnValue(of({})),
  mutate: vi.fn().mockReturnValue(of({})),
};
const mockToast = { success: vi.fn(), error: vi.fn() };
const mockBonusPeriodService = {
  load: vi.fn().mockResolvedValue(undefined),
  bonusPeriods: vi.fn(() => []),
};
const mockBonusService = {
  load: vi.fn().mockResolvedValue(undefined),
  compute: vi.fn().mockResolvedValue(undefined),
  scores: vi.fn(() => []),
  meta: vi.fn(() => ({ totalPages: 0, totalElements: 0 })),
  loading: vi.fn(() => false),
  computing: vi.fn(() => false),
  lastComputedAt: vi.fn(() => null),
};
const mockUserService = { role: vi.fn(() => null) };
const mockExportService = { export: vi.fn().mockResolvedValue(undefined) };
const mockRouter = { navigate: vi.fn().mockResolvedValue(true) };
const mockRoute = {
  params: of({ view: 'staffing' }),
  snapshot: { queryParams: {}, params: { view: 'staffing' } },
};

// Shorthand to bypass TypeScript's protected access check for test assertions.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const asAny = (x: unknown) => x as any;

function configureModule() {
  TestBed.configureTestingModule({
    imports: [BonusCalculatorPageComponent],
    providers: [
      { provide: Apollo, useValue: mockApollo },
      { provide: ToastService, useValue: mockToast },
      { provide: BonusPeriodService, useValue: mockBonusPeriodService },
      { provide: BonusCalculatorService, useValue: mockBonusService },
      { provide: UserService, useValue: mockUserService },
      { provide: UtilizationBonusExportService, useValue: mockExportService },
      { provide: Router, useValue: mockRouter },
      { provide: ActivatedRoute, useValue: mockRoute },
    ],
  });
}

describe('BonusCalculatorPageComponent', () => {
  beforeEach(() => {
    vi.clearAllMocks();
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

  describe('ngOnInit - no bonusPeriodId in queryParams', () => {
    it('loads bonus periods when no bonusPeriodId in queryParams', async () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(mockBonusPeriodService.load).toHaveBeenCalled();
    });

    it('initialises store with null when no bonus periods exist', async () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      vi.spyOn(asAny(fixture.componentInstance).store, 'initialize').mockResolvedValue(undefined);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(asAny(fixture.componentInstance).store.initialize).toHaveBeenCalledWith(null);
    });
  });

  describe('ngOnInit - bonusPeriodId in queryParams', () => {
    beforeEach(() => {
      TestBed.overrideProvider(ActivatedRoute, {
        useValue: {
          params: of({ view: 'staffing' }),
          snapshot: { queryParams: { bonusPeriodId: 'bp-123' }, params: { view: 'staffing' } },
        },
      });
    });

    it('initialises store directly with the bonusPeriodId from queryParams', async () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      vi.spyOn(asAny(fixture.componentInstance).store, 'initialize').mockResolvedValue(undefined);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(asAny(fixture.componentInstance).store.initialize).toHaveBeenCalledWith('bp-123');
    });

    it('does not load bonus periods a second time from the page when bonusPeriodId is in queryParams', async () => {
      expect.assertions(1);
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      vi.spyOn(asAny(fixture.componentInstance).store, 'initialize').mockResolvedValue(undefined);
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
      expect(asAny(fixture.componentInstance).tableTitle()).toBe('');
    });

    it('lastCalculatedLabel is empty string when lastComputedAt is null', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).lastCalculatedLabel()).toBe('');
    });

    it('isAdmin is false when user role is null', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).isAdmin()).toBe(false);
    });

    it('isFinance is false in staffing view with null role', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).isFinance()).toBe(false);
    });

    it('groupBadgeColumnIndex is 1 in staffing view', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).groupBadgeColumnIndex()).toBe(1);
    });

    it('actionButtonConfig returns Calculate Monthly Scores in staffing view', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      const config = asAny(fixture.componentInstance).actionButtonConfig();
      expect(config.label).toBe('Calculate Monthly Scores');
      expect(config.variant).toBe('primary');
      expect(config.icon).toBe('calculator');
    });

    it('actionButtonConfig is disabled when no bonusPeriodId', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).actionButtonConfig().disabled).toBe(true);
    });

    it('tableGroups is empty array when store has no scores', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).tableGroups()).toEqual([]);
    });
  });

  describe('onActionButtonClicked()', () => {
    it('calls store.computeScores in staffing view (not finance)', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      const c = asAny(fixture.componentInstance);
      vi.spyOn(c.store, 'computeScores').mockResolvedValue(undefined);
      c.onActionButtonClicked();
      expect(c.store.computeScores).toHaveBeenCalled();
    });
  });

  describe('onBonusPeriodSelect()', () => {
    it('calls store.selectBonusPeriod with the given id', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      const c = asAny(fixture.componentInstance);
      vi.spyOn(c.store, 'selectBonusPeriod').mockResolvedValue(undefined);
      c.onBonusPeriodSelect('bp-42');
      expect(c.store.selectBonusPeriod).toHaveBeenCalledWith('bp-42');
    });

    it('navigates to update queryParams when id is non-empty', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      const c = asAny(fixture.componentInstance);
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
      const c = asAny(fixture.componentInstance);
      vi.spyOn(c.store, 'selectBonusPeriod').mockResolvedValue(undefined);
      c.onBonusPeriodSelect('');
      expect(mockRouter.navigate).toHaveBeenCalledWith(
        [],
        expect.objectContaining({ queryParams: {} }),
      );
    });
  });

  describe('onExportClicked()', () => {
    it('does nothing when bonusPeriodId is null', async () => {
      expect.assertions(1);
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await asAny(fixture.componentInstance).onExportClicked();
      expect(mockExportService.export).not.toHaveBeenCalled();
    });
  });

  describe('viewBonusScores()', () => {
    it('navigates to the bonus-scores route', () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      asAny(fixture.componentInstance).viewBonusScores();
      expect(mockRouter.navigate).toHaveBeenCalledWith(
        [expect.stringContaining('bonus-scores')],
        expect.any(Object),
      );
    });

    it('includes bonusPeriodId in queryParams when a period is selected', async () => {
      const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
      fixture.detectChanges();
      await fixture.whenStable(); // drain ngOnInit's bonus-period-load callback first
      await asAny(fixture.componentInstance).store.initialize('bp-1');
      asAny(fixture.componentInstance).viewBonusScores();
      expect(mockRouter.navigate).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ queryParams: { bonusPeriodId: 'bp-1' } }),
      );
    });
  });
});

describe('BonusCalculatorPageComponent — Finance role', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [BonusCalculatorPageComponent],
      providers: [
        { provide: Apollo, useValue: mockApollo },
        { provide: ToastService, useValue: mockToast },
        { provide: BonusPeriodService, useValue: mockBonusPeriodService },
        { provide: BonusCalculatorService, useValue: mockBonusService },
        { provide: UserService, useValue: { role: () => 'FINANCE' } },
        { provide: UtilizationBonusExportService, useValue: mockExportService },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: mockRoute },
      ],
    });
  });

  it('isFinance is true when user role is FINANCE', () => {
    const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
    fixture.detectChanges();
    expect(asAny(fixture.componentInstance).isFinance()).toBe(true);
  });

  it('shows the "View Bonus Scores" button for Finance users', () => {
    const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('auts-button[label="View Bonus Scores"]');
    expect(button).not.toBeNull();
  });

  it('shows the "Export Monthly Bonus" action button for Finance users', () => {
    const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
    fixture.detectChanges();
    const config = asAny(fixture.componentInstance).actionButtonConfig();
    expect(config.label).toBe('Export Monthly Bonus');
  });
});

describe('BonusCalculatorPageComponent — Admin viewing Finance tab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [BonusCalculatorPageComponent],
      providers: [
        provideRouter([]),
        { provide: Apollo, useValue: mockApollo },
        { provide: ToastService, useValue: mockToast },
        { provide: BonusPeriodService, useValue: mockBonusPeriodService },
        { provide: BonusCalculatorService, useValue: mockBonusService },
        { provide: UserService, useValue: { role: () => 'ADMIN' } },
        { provide: UtilizationBonusExportService, useValue: mockExportService },
        {
          provide: ActivatedRoute,
          useValue: {
            params: of({ view: 'finance' }),
            snapshot: { queryParams: {}, params: { view: 'finance' } },
          },
        },
      ],
    });
  });

  it('isAdminViewingFinance is true', () => {
    const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
    fixture.detectChanges();
    expect(asAny(fixture.componentInstance).isAdminViewingFinance()).toBe(true);
  });

  it('hides the "View Bonus Scores" button', () => {
    const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('auts-button[label="View Bonus Scores"]');
    expect(button).toBeNull();
  });
});
