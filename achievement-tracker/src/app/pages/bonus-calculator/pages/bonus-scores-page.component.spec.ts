import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { BonusScoresPageComponent } from './bonus-scores-page.component';
import { BonusScoresService } from '@core/services/bonus-scores/bonus-scores.service';
import { PiService } from '@core/services/pi/pi.service';
import { ToastService } from '@core/services/toast/toast.service';
import { UserService } from '@core/services/user/user.service';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const asAny = (x: unknown) => x as any;

const mockBonusScoresService = {
  piBonuses: vi.fn(() => []),
  piMeta: vi.fn(() => ({ totalPages: 0, totalElements: 0 })),
  piLoading: vi.fn(() => false),
  computing: vi.fn(() => false),
  monthlyLoading: vi.fn(() => false),
  monthlyGroups: vi.fn(() => []),
  seniorityMap: vi.fn(() => new Map<string, string>()),
  projectMap: vi.fn(() => new Map<string, string>()),
  lastComputedAt: vi.fn(() => null),
  loadPiBonuses: vi.fn().mockResolvedValue(undefined),
  loadEnrichmentData: vi.fn().mockResolvedValue(undefined),
  computeScores: vi.fn().mockResolvedValue(undefined),
  loadMonthlyGroups: vi.fn().mockResolvedValue(undefined),
};

const mockPiService = {
  load: vi.fn().mockResolvedValue(undefined),
  loadJustEndedPi: vi.fn().mockResolvedValue(null),
  piPeriods: vi.fn(() => []),
};

const mockToast = { success: vi.fn(), error: vi.fn() };
const mockUserService = { role: vi.fn(() => null) };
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
        { provide: PiService, useValue: mockPiService },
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

  describe('ngOnInit - no piPeriodId in queryParams', () => {
    it('calls piService.loadJustEndedPi', async () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(mockPiService.loadJustEndedPi).toHaveBeenCalled();
    });

    it('initialises store with null when loadJustEndedPi resolves null', async () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      vi.spyOn(asAny(fixture.componentInstance).store, 'initialize').mockResolvedValue(undefined);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(asAny(fixture.componentInstance).store.initialize).toHaveBeenCalledWith(null);
    });
  });

  describe('ngOnInit - piPeriodId in queryParams', () => {
    beforeEach(() => {
      TestBed.overrideProvider(ActivatedRoute, {
        useValue: {
          params: of({ view: 'staffing' }),
          snapshot: { queryParams: { piPeriodId: 'pi-99' }, params: { view: 'staffing' } },
        },
      });
    });

    it('initialises store with piPeriodId from queryParams', async () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      vi.spyOn(asAny(fixture.componentInstance).store, 'initialize').mockResolvedValue(undefined);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(asAny(fixture.componentInstance).store.initialize).toHaveBeenCalledWith('pi-99');
    });

    it('updates breadcrumb back-link to include piPeriodId', async () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      vi.spyOn(asAny(fixture.componentInstance).store, 'initialize').mockResolvedValue(undefined);
      fixture.detectChanges();
      await fixture.whenStable();
      const breadcrumbs = asAny(fixture.componentInstance).breadcrumbs();
      expect(breadcrumbs[0].queryParams).toEqual({ piPeriodId: 'pi-99' });
    });

    it('does not call loadJustEndedPi when piPeriodId is present', async () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      vi.spyOn(asAny(fixture.componentInstance).store, 'initialize').mockResolvedValue(undefined);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(mockPiService.loadJustEndedPi).not.toHaveBeenCalled();
    });
  });

  describe('computed properties', () => {
    it('isAdmin is false when role is null', () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).isAdmin()).toBe(false);
    });

    it('lastCalculatedLabel is empty string when lastComputedAt is null', () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).lastCalculatedLabel()).toBe('');
    });

    it('bonusSeniorityLabel is empty string when no employee selected', () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).bonusSeniorityLabel()).toBe('');
    });

    it('bonusRows is empty array when store has no monthly groups', () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).bonusRows()).toEqual([]);
    });
  });

  describe('onPiPeriodSelect()', () => {
    it('calls store.selectPiPeriod with the given id', () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      const c = asAny(fixture.componentInstance);
      vi.spyOn(c.store, 'selectPiPeriod').mockResolvedValue(undefined);
      c.onPiPeriodSelect('pi-1');
      expect(c.store.selectPiPeriod).toHaveBeenCalledWith('pi-1');
    });

    it('navigates to update queryParams when id is non-empty', () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      const c = asAny(fixture.componentInstance);
      vi.spyOn(c.store, 'selectPiPeriod').mockResolvedValue(undefined);
      c.onPiPeriodSelect('pi-1');
      expect(mockRouter.navigate).toHaveBeenCalledWith(
        [],
        expect.objectContaining({ queryParams: { piPeriodId: 'pi-1' } }),
      );
    });

    it('updates breadcrumbs back-link with piPeriodId when id is non-empty', () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      const c = asAny(fixture.componentInstance);
      vi.spyOn(c.store, 'selectPiPeriod').mockResolvedValue(undefined);
      c.onPiPeriodSelect('pi-1');
      const breadcrumbs = c.breadcrumbs();
      expect(breadcrumbs[0].queryParams).toEqual({ piPeriodId: 'pi-1' });
    });

    it('clears breadcrumb queryParams when id is empty', () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      const c = asAny(fixture.componentInstance);
      vi.spyOn(c.store, 'selectPiPeriod').mockResolvedValue(undefined);
      c.onPiPeriodSelect('');
      const breadcrumbs = c.breadcrumbs();
      expect(breadcrumbs[0].queryParams).toBeUndefined();
    });
  });

  describe('openModal()', () => {
    it('calls store.selectEmployee with the bonus item', () => {
      const fixture = TestBed.createComponent(BonusScoresPageComponent);
      fixture.detectChanges();
      const c = asAny(fixture.componentInstance);
      vi.spyOn(c.store, 'selectEmployee').mockResolvedValue(undefined);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const bonus = { employee: { id: 'emp-1', fullName: 'Alice' } } as any;
      c.openModal(bonus);
      expect(c.store.selectEmployee).toHaveBeenCalledWith(bonus);
    });
  });
});
