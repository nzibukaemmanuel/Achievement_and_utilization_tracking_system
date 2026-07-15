import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { signal } from '@angular/core';
import { BonusPeriodDetailComponent } from './bonus-period-detail.component';
import { BonusPeriodDetailStore } from '@store/bonus-period-detail.store';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { PiService } from '@core/services/pi/pi.service';
import { ProjectsService } from '@core/services/resources/projects.service';
import type { BonusPeriod } from '@core/types/bonus-period.types';
import type { Project } from '@core/types/project.types';

const makeBonusPeriod = (overrides: Partial<BonusPeriod> = {}): BonusPeriod => ({
  id: 'bp-1',
  code: 'BP-26.3',
  startDate: '2026-01-01',
  endDate: '2026-04-30',
  status: 'ACTIVE',
  createdAt: '2026-01-05',
  updatedAt: '2026-01-05',
  createdBy: { id: 'u-1', fullName: 'Bright Chris', email: 'bright@amalitech.com' },
  piPeriod: null,
  clientProjects: [],
  ...overrides,
});

describe('BonusPeriodDetailComponent', () => {
  let mockBonusPeriodService: { getById: ReturnType<typeof vi.fn> };
  let mockPiService: { getProjectScores: ReturnType<typeof vi.fn> };
  let mockProjectsService: {
    projects: ReturnType<typeof signal<Project[]>>;
    loadByPiPeriod: ReturnType<typeof vi.fn>;
  };
  let mockRoute: {
    snapshot: {
      paramMap: ReturnType<typeof convertToParamMap>;
      queryParamMap: ReturnType<typeof convertToParamMap>;
    };
  };

  beforeEach(() => {
    mockRoute = {
      snapshot: {
        paramMap: convertToParamMap({ id: 'bp-1' }),
        queryParamMap: convertToParamMap({}),
      },
    };
    mockBonusPeriodService = {
      getById: vi.fn().mockResolvedValue(makeBonusPeriod()),
    };
    mockPiService = {
      getProjectScores: vi.fn().mockResolvedValue({
        piPeriod: { id: 'pi-1', code: 'PI-26.1' },
        metricColumns: [],
        projectScores: [],
      }),
    };
    mockProjectsService = {
      projects: signal<Project[]>([]),
      loadByPiPeriod: vi.fn().mockResolvedValue(undefined),
    };

    TestBed.configureTestingModule({
      imports: [BonusPeriodDetailComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: mockRoute },
        { provide: BonusPeriodService, useValue: mockBonusPeriodService },
        { provide: PiService, useValue: mockPiService },
      ],
    });
    TestBed.overrideComponent(BonusPeriodDetailComponent, {
      set: {
        providers: [
          BonusPeriodDetailStore,
          { provide: ProjectsService, useValue: mockProjectsService },
        ],
      },
    });
  });

  it('renders without error', () => {
    expect(() => {
      const fixture = TestBed.createComponent(BonusPeriodDetailComponent);
      fixture.detectChanges();
    }).not.toThrow();
  });

  it('loads the bonus period for the routed id', () => {
    const fixture = TestBed.createComponent(BonusPeriodDetailComponent);
    fixture.detectChanges();

    expect(mockBonusPeriodService.getById).toHaveBeenCalledWith('bp-1');
  });

  it('renders the bonus period code in the page title', async () => {
    const fixture = TestBed.createComponent(BonusPeriodDetailComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    await mockBonusPeriodService.getById.mock.results[0]?.value;
    fixture.detectChanges();

    const heading = fixture.nativeElement.querySelector('h1');
    expect(heading?.textContent).toContain('BP-26.3-Projects');
  });

  it('renders the PI period code and date range in the summary card', async () => {
    mockBonusPeriodService.getById.mockResolvedValue(
      makeBonusPeriod({
        piPeriod: {
          id: 'pi-1',
          code: 'PI-26.1',
          startDate: '2026-01-01',
          endDate: '2026-03-31',
          status: 'COMPLETED',
        },
      }),
    );
    const fixture = TestBed.createComponent(BonusPeriodDetailComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('PI-26.1 (Jan - Mar)');
  });

  it('renders the Client Projects and Internal Projects tabs', async () => {
    const fixture = TestBed.createComponent(BonusPeriodDetailComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const tabs = fixture.nativeElement.querySelectorAll('[role="tab"]');
    const labels = Array.from(tabs).map((el: unknown) => (el as HTMLElement).textContent?.trim());
    expect(labels).toEqual(['Client Projects', 'Internal Projects']);
  });

  it('restores the active tab from the "tab" query param on init', () => {
    mockRoute.snapshot.queryParamMap = convertToParamMap({ tab: 'internal' });
    const fixture = TestBed.createComponent(BonusPeriodDetailComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance['store'].activeTab()).toBe('internal');
  });

  it('ignores an invalid "tab" query param on init', () => {
    mockRoute.snapshot.queryParamMap = convertToParamMap({ tab: 'bogus' });
    const fixture = TestBed.createComponent(BonusPeriodDetailComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance['store'].activeTab()).toBe('client');
  });

  it('onTabSelect updates the store and reflects the tab in the URL', async () => {
    const fixture = TestBed.createComponent(BonusPeriodDetailComponent);
    fixture.detectChanges();
    const comp = fixture.componentInstance;

    comp['onTabSelect']('internal');
    await fixture.whenStable();

    expect(comp['store'].activeTab()).toBe('internal');
    const router = TestBed.inject(Router);
    expect(router.routerState.snapshot.root.queryParamMap.get('tab')).toBe('internal');
  });
});
