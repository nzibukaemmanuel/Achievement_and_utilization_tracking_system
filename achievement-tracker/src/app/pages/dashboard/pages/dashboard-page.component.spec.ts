import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { patchState } from '@ngrx/signals';
import { unprotected } from '@ngrx/signals/testing';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { DashboardPageComponent } from './dashboard-page.component';
import { DashboardService } from '@core/services/dashboard/dashboard.service';
import {
  DashboardPiRow,
  DashboardPiItem,
  TopProject,
  ProjectTypeSlice,
  WorkforceTrendData,
} from '@core/types/dashboard.types';

const makePiRow = (overrides: Partial<DashboardPiRow> = {}): DashboardPiRow => ({
  id: '1',
  code: 'PI-25.1',
  startDate: '2025-01-01',
  createdAt: '2025-01-01',
  status: 'ACTIVE',
  ...overrides,
});

describe('DashboardPageComponent', () => {
  let mockService: {
    loading: ReturnType<typeof signal<boolean>>;
    activePiCode: ReturnType<typeof signal<string | null>>;
    totalProjects: ReturnType<typeof signal<number>>;
    totalInactivePis: ReturnType<typeof signal<number>>;
    totalConfigurations: ReturnType<typeof signal<number>>;
    recentPis: ReturnType<typeof signal<DashboardPiRow[]>>;
    topProjects: ReturnType<typeof signal<TopProject[]>>;
    projectTypeSlices: ReturnType<typeof signal<ProjectTypeSlice[]>>;
    allPiPeriods: ReturnType<typeof signal<DashboardPiItem[]>>;
    workforceTrend: ReturnType<typeof signal<WorkforceTrendData | null>>;
    allocationLoading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
    fetchWorkforceTrend: ReturnType<typeof vi.fn>;
  };

  const mockApollo = {
    query: vi.fn().mockReturnValue(of({ data: null })),
    mutate: vi.fn().mockReturnValue(of({ data: null })),
  };

  beforeEach(() => {
    mockService = {
      loading: signal(false),
      activePiCode: signal<string | null>('PI-25.1'),
      totalProjects: signal(10),
      totalInactivePis: signal(3),
      totalConfigurations: signal(5),
      recentPis: signal<DashboardPiRow[]>([]),
      topProjects: signal<TopProject[]>([]),
      projectTypeSlices: signal<ProjectTypeSlice[]>([]),
      allPiPeriods: signal<DashboardPiItem[]>([]),
      workforceTrend: signal<WorkforceTrendData | null>(null),
      allocationLoading: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
      fetchWorkforceTrend: vi.fn().mockResolvedValue(undefined),
    };

    TestBed.configureTestingModule({
      imports: [DashboardPageComponent],
      providers: [
        provideRouter([]),
        { provide: Apollo, useValue: mockApollo },
        { provide: DashboardService, useValue: mockService },
      ],
    });
  });

  afterEach(() => vi.clearAllMocks());

  const create = () => {
    const fixture = TestBed.createComponent(DashboardPageComponent);
    fixture.detectChanges();
    return fixture;
  };

  const getStore = (fixture: ReturnType<typeof create>) => fixture.componentInstance['store'];

  it('renders the Dashboard heading', () => {
    const fixture = create();
    expect(fixture.nativeElement.querySelector('h1')?.textContent?.trim()).toBe('Dashboard');
  });

  it('shows the loading spinner while data is loading', () => {
    mockService.loading.set(true);
    const fixture = create();
    expect(fixture.nativeElement.querySelector('auts-spinner')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('h1')).toBeFalsy();
  });

  it('hides the spinner and shows content when not loading', () => {
    mockService.loading.set(false);
    const fixture = create();
    expect(fixture.nativeElement.querySelector('auts-spinner')).toBeFalsy();
    expect(fixture.nativeElement.querySelector('h1')).toBeTruthy();
  });

  it('renders 4 stat cards', () => {
    const fixture = create();
    const cards = fixture.nativeElement.querySelectorAll('.shadow-card');
    expect(cards.length).toBe(4);
  });

  it('stat cards reflect service signal values', () => {
    mockService.activePiCode.set('PI-26.1');
    mockService.totalProjects.set(42);
    mockService.totalConfigurations.set(7);
    mockService.totalInactivePis.set(12);

    const fixture = create();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('PI-26.1');
    expect(el.textContent).toContain('42');
    expect(el.textContent).toContain('7');
    expect(el.textContent).toContain('12');
  });

  it('shows the "—" placeholder when there is no active PI', () => {
    mockService.activePiCode.set(null);
    const fixture = create();
    expect(fixture.nativeElement.textContent).toContain('—');
  });

  it('shows the bar chart empty state when there are no top projects', () => {
    mockService.topProjects.set([]);
    const fixture = create();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('No project scores available for the active PI');
  });

  it('shows the pie chart empty state when there are no project type slices', () => {
    mockService.projectTypeSlices.set([]);
    const fixture = create();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('No project data available');
  });

  it('renders the PI table when recent PIs exist', () => {
    mockService.recentPis.set([makePiRow()]);
    const fixture = create();
    expect(fixture.nativeElement.querySelector('auts-table')).toBeTruthy();
  });

  it('calls DashboardService.load() on init via the store hook', () => {
    create();
    expect(mockService.load).toHaveBeenCalledOnce();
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

  describe('statusConfig', () => {
    it('maps ACTIVE to "Active"', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      expect(comp['statusConfig'].value(makePiRow({ status: 'ACTIVE' }))).toBe('Active');
    });

    it('maps UPCOMING to "Upcoming"', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      expect(comp['statusConfig'].value(makePiRow({ status: 'UPCOMING' }))).toBe('Upcoming');
    });

    it('falls back to raw status for unknown values', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      expect(comp['statusConfig'].value(makePiRow({ status: 'CUSTOM' }))).toBe('CUSTOM');
    });
  });

  describe('columns config', () => {
    type CellCol = { header: string; cell: (item: DashboardPiRow) => string };

    it('Name column returns the PI code', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      const nameCol = comp['columns'].find((c) => c.header === 'Name') as CellCol;
      expect(nameCol.cell(makePiRow({ code: 'PI-25.3' }))).toBe('PI-25.3');
    });

    it('Date Created column formats the createdAt date', () => {
      const fixture = create();
      const comp = fixture.componentInstance;
      const dateCol = comp['columns'].find((c) => c.header === 'Date Created') as CellCol;
      expect(dateCol.cell(makePiRow({ createdAt: '2025-01-15' }))).toBeTruthy();
    });
  });
});
