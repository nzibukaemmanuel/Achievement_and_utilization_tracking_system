import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { signal } from '@angular/core';
import { patchState } from '@ngrx/signals';
import { unprotected } from '@ngrx/signals/testing';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { DashboardPageComponent } from './dashboard-page.component';
import { DashboardService } from '@core/services/dashboard/dashboard.service';
import { ThemeService } from '@core/services/theme/theme.service';
import { UserService } from '@core/services/user/user.service';
import { UserRole } from '@core/enums/user-role.enum';
import { BonusExpenditureExportService } from '@core/services/bonus-expenditure/bonus-expenditure-export.service';
import type { DashboardPiSummary, DashboardBonusPeriodSummary } from '@core/types/dashboard.types';

const mockUserService = { role: vi.fn<() => string>(() => UserRole.Admin) };
const mockThemeService = { isDark: vi.fn(() => false) };
const mockExportService = {
  exportAsExcel: vi.fn().mockResolvedValue(undefined),
  exportAsPdf: vi.fn(),
  exportAsCsv: vi.fn(),
};

const localStorageStore: Record<string, string> = {};
const localStorageMock = {
  getItem: (k: string) => localStorageStore[k] ?? null,
  setItem: (k: string, v: string) => {
    localStorageStore[k] = v;
  },
  removeItem: (k: string) => {
    delete localStorageStore[k];
  },
  clear: () => {
    Object.keys(localStorageStore).forEach((k) => delete localStorageStore[k]);
  },
};

beforeAll(() => {
  vi.stubGlobal('localStorage', localStorageMock);
});

afterAll(() => {
  vi.unstubAllGlobals();
});

describe('DashboardPageComponent', () => {
  let mockService: {
    loading: ReturnType<typeof signal<boolean>>;
    overviewLoading: ReturnType<typeof signal<boolean>>;
    pi: ReturnType<typeof signal<DashboardPiSummary>>;
    bonusPeriod: ReturnType<typeof signal<DashboardBonusPeriodSummary>>;
    workforceTrend: ReturnType<typeof signal<null>>;
    allocationLoading: ReturnType<typeof signal<boolean>>;
    bonusWorkforceTrend: ReturnType<typeof signal<null>>;
    bonusExpenditureReport: ReturnType<typeof signal<null>>;
    bonusCountryReports: ReturnType<typeof signal<{ country: string; grandTotal: number }[]>>;
    bonusExpenditureLoading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
    loadIfNeeded: ReturnType<typeof vi.fn>;
    fetchOverviewByBonusPeriod: ReturnType<typeof vi.fn>;
    fetchWorkforceTrend: ReturnType<typeof vi.fn>;
    fetchBonusExpenditure: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mockService = {
      loading: signal(false),
      overviewLoading: signal(false),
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
      workforceTrend: signal(null),
      allocationLoading: signal(false),
      bonusWorkforceTrend: signal(null),
      bonusExpenditureReport: signal(null),
      bonusCountryReports: signal([]),
      bonusExpenditureLoading: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
      loadIfNeeded: vi.fn(),
      fetchOverviewByBonusPeriod: vi.fn().mockResolvedValue(undefined),
      fetchWorkforceTrend: vi.fn().mockResolvedValue(undefined),
      fetchBonusExpenditure: vi.fn().mockResolvedValue(undefined),
    };

    TestBed.configureTestingModule({
      imports: [DashboardPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: Apollo,
          useValue: {
            query: vi.fn().mockReturnValue(of({ data: null })),
            mutate: vi.fn().mockReturnValue(of({ data: null })),
          },
        },
        { provide: DashboardService, useValue: mockService },
        { provide: ThemeService, useValue: mockThemeService },
        { provide: UserService, useValue: mockUserService },
        { provide: BonusExpenditureExportService, useValue: mockExportService },
      ],
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
    mockUserService.role.mockReturnValue(UserRole.Admin);
    localStorage.clear();
  });

  const create = () => {
    const fixture = TestBed.createComponent(DashboardPageComponent);
    fixture.detectChanges();
    return fixture;
  };

  const getStore = (fixture: ReturnType<typeof create>) => fixture.componentInstance['store'];

  it('renders the Dashboard heading', () => {
    expect(create().nativeElement.querySelector('h1')?.textContent?.trim()).toBe('Dashboard');
  });

  it('shows the loading spinner overlay while data is loading, without unmounting the outlet', () => {
    mockService.loading.set(true);
    const fixture = create();
    expect(fixture.nativeElement.querySelector('auts-spinner')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('router-outlet')).toBeTruthy();
  });

  it('hides the spinner while the outlet stays mounted when not loading', () => {
    mockService.loading.set(false);
    const fixture = create();
    expect(fixture.nativeElement.querySelector('auts-spinner')).toBeFalsy();
    expect(fixture.nativeElement.querySelector('router-outlet')).toBeTruthy();
  });

  it('calls DashboardService.loadIfNeeded() on init via the store hook', () => {
    create();
    expect(mockService.loadIfNeeded).toHaveBeenCalledOnce();
  });

  describe('menu toggle', () => {
    it('toggleMenu() sets openMenuId', () => {
      const fixture = create();
      const s = getStore(fixture);
      s.toggleMenu('pi-1');
      expect(s.openMenuId()).toBe('pi-1');
    });

    it('toggleMenu() with the same id closes the menu', () => {
      const fixture = create();
      const s = getStore(fixture);
      patchState(unprotected(s), { openMenuId: 'pi-1' });
      s.toggleMenu('pi-1');
      expect(s.openMenuId()).toBeNull();
    });

    it('closeMenu() sets openMenuId to null', () => {
      const fixture = create();
      const s = getStore(fixture);
      patchState(unprotected(s), { openMenuId: 'pi-1' });
      s.closeMenu();
      expect(s.openMenuId()).toBeNull();
    });
  });

  describe('onDocumentClick', () => {
    it('closes the menu when the click target is not inside a dropdown', () => {
      const fixture = create();
      const s = getStore(fixture);
      patchState(unprotected(s), { openMenuId: 'pi-1' });
      const outsideEl = document.createElement('div');
      fixture.componentInstance['onDocumentClick']({ target: outsideEl } as unknown as Event);
      expect(s.openMenuId()).toBeNull();
    });

    it('keeps the menu open when the click target is inside a dropdown', () => {
      const fixture = create();
      const s = getStore(fixture);
      patchState(unprotected(s), { openMenuId: 'pi-1' });
      const dropdownEl = document.createElement('div');
      dropdownEl.setAttribute('data-dropdown', '');
      fixture.componentInstance['onDocumentClick']({ target: dropdownEl } as unknown as Event);
      expect(s.openMenuId()).toBe('pi-1');
    });

    it('closes the export dropdown when clicking outside data-export-dropdown', () => {
      const fixture = create();
      const s = getStore(fixture);
      patchState(unprotected(s), { exportDropdownOpen: true });
      const outsideEl = document.createElement('div');
      fixture.componentInstance['onDocumentClick']({ target: outsideEl } as unknown as Event);
      expect(s.exportDropdownOpen()).toBe(false);
    });

    it('keeps the export dropdown open when clicking inside data-export-dropdown', () => {
      const fixture = create();
      const s = getStore(fixture);
      patchState(unprotected(s), { exportDropdownOpen: true });
      const exportEl = document.createElement('div');
      exportEl.setAttribute('data-export-dropdown', '');
      fixture.componentInstance['onDocumentClick']({ target: exportEl } as unknown as Event);
      expect(s.exportDropdownOpen()).toBe(true);
    });
  });

  describe('toggleExportDropdown', () => {
    it('opens the export menu on first call and sets position', () => {
      const fixture = create();
      const s = getStore(fixture);
      const btn = document.createElement('button');
      Object.defineProperty(btn, 'getBoundingClientRect', {
        value: () => ({ bottom: 50, right: 300 }),
      });
      const event = new MouseEvent('click');
      Object.defineProperty(event, 'currentTarget', { value: btn, writable: false });
      fixture.componentInstance['toggleExportDropdown'](event);
      expect(s.exportDropdownOpen()).toBe(true);
      expect(s.exportMenuPosition().top).toBe(54);
    });

    it('closes the export menu when already open', () => {
      const fixture = create();
      const s = getStore(fixture);
      patchState(unprotected(s), { exportDropdownOpen: true });
      const btn = document.createElement('button');
      Object.defineProperty(btn, 'getBoundingClientRect', { value: () => ({}) });
      const event = new MouseEvent('click');
      Object.defineProperty(event, 'currentTarget', { value: btn, writable: false });
      fixture.componentInstance['toggleExportDropdown'](event);
      expect(s.exportDropdownOpen()).toBe(false);
    });
  });

  describe('showTabNav', () => {
    it('shows the tab nav for Admin (multiple accessible tabs)', () => {
      mockUserService.role.mockReturnValue(UserRole.Admin);
      const fixture = create();
      expect(fixture.componentInstance['tabs']().length).toBeGreaterThan(1);
      expect(fixture.nativeElement.querySelector('auts-tab-nav')).toBeTruthy();
    });

    it('hides the tab nav for Finance (single accessible tab)', () => {
      mockUserService.role.mockReturnValue(UserRole.Finance);
      const fixture = create();
      expect(fixture.componentInstance['tabs']()).toHaveLength(1);
      expect(fixture.nativeElement.querySelector('auts-tab-nav')).toBeFalsy();
    });

    it('hides the tab nav for Delivery Coach (Overview only)', () => {
      mockUserService.role.mockReturnValue(UserRole.DeliveryCoach);
      const fixture = create();
      expect(fixture.componentInstance['tabs']()).toEqual([
        expect.objectContaining({ route: 'overview' }),
      ]);
      expect(fixture.nativeElement.querySelector('auts-tab-nav')).toBeFalsy();
    });
  });

  describe('isBonusTab', () => {
    it('is false when the URL does not include bonus-expenditure', () => {
      const router = TestBed.inject(Router);
      void router.navigate(['/']);
      const fixture = create();
      expect(fixture.componentInstance['isBonusTab']()).toBe(false);
    });
  });
});
