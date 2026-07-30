import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { BonusPeriodDetailComponent } from './bonus-period-detail.component';
import { BonusPeriodDetailStore } from '@store/bonus-period-detail.store';
import { BonusPeriodService } from '@core/services/bonus-period/bonus-period.service';
import { PiService } from '@core/services/pi/pi.service';
import { ProjectsService } from '@core/services/resources/projects.service';
import { UserService } from '@core/services/user/user.service';
import type { BonusPeriod } from '@core/types/bonus-period.types';
import type { Project } from '@core/types/project.types';

const mockUserService = { role: signal('ADMIN') };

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
    getAllProjects: ReturnType<typeof vi.fn>;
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
      getAllProjects: vi.fn().mockResolvedValue([]),
    };
    mockUserService.role.set('ADMIN');

    TestBed.configureTestingModule({
      imports: [BonusPeriodDetailComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: mockRoute },
        { provide: BonusPeriodService, useValue: mockBonusPeriodService },
        { provide: PiService, useValue: mockPiService },
        { provide: UserService, useValue: mockUserService },
        { provide: Apollo, useValue: { query: vi.fn().mockReturnValue(of({ data: null })) } },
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

  it('renders the Client Projects, Internal Projects, Cap Override History, and Finance Entry History tabs', async () => {
    const fixture = TestBed.createComponent(BonusPeriodDetailComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const tabs = fixture.nativeElement.querySelectorAll('[role="tab"]');
    const labels = Array.from(tabs).map((el: unknown) => (el as HTMLElement).textContent?.trim());
    expect(labels).toEqual([
      'Client Projects',
      'Internal Projects',
      'Cap Override History',
      'Finance Entry History',
    ]);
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

  it('shows the Add Project button on the Client Projects tab for an admin', async () => {
    const fixture = TestBed.createComponent(BonusPeriodDetailComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button'),
    ) as HTMLButtonElement[];
    expect(buttons.some((b) => b.textContent?.includes('Add Project'))).toBe(true);
  });

  it('shows the Add Project button for the Staffing Team', async () => {
    mockUserService.role.set('STAFFING_TEAM');
    const fixture = TestBed.createComponent(BonusPeriodDetailComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button'),
    ) as HTMLButtonElement[];
    expect(buttons.some((b) => b.textContent?.includes('Add Project'))).toBe(true);
  });

  it('hides the Add Project button for Finance', async () => {
    mockUserService.role.set('FINANCE');
    const fixture = TestBed.createComponent(BonusPeriodDetailComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button'),
    ) as HTMLButtonElement[];
    expect(buttons.some((b) => b.textContent?.includes('Add Project'))).toBe(false);
  });

  it('visually hides the Add Project button on the Internal Projects tab', async () => {
    const fixture = TestBed.createComponent(BonusPeriodDetailComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.componentInstance['onTabSelect']('internal');
    fixture.detectChanges();

    const wrapper = fixture.nativeElement.querySelector('[data-add-project-wrapper]');
    expect(wrapper?.classList.contains('invisible')).toBe(true);
  });

  it('opens the add-project modal when the Add Project button is clicked', async () => {
    const fixture = TestBed.createComponent(BonusPeriodDetailComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const comp = fixture.componentInstance;

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button'),
    ) as HTMLButtonElement[];
    buttons.find((b) => b.textContent?.includes('Add Project'))?.click();
    fixture.detectChanges();

    expect(comp['store'].showAddProjectModal()).toBe(true);
  });

  it('disables the Add Project button for a finalized Utilization Period', async () => {
    mockBonusPeriodService.getById.mockResolvedValue(makeBonusPeriod({ status: 'FINALIZED' }));
    const fixture = TestBed.createComponent(BonusPeriodDetailComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button'),
    ) as HTMLButtonElement[];
    const addProjectButton = buttons.find((b) => b.textContent?.includes('Add Project'));
    expect(addProjectButton?.disabled).toBe(true);
  });

  it('disables the Add Project button for a Utilization Period in Finance Review', async () => {
    mockBonusPeriodService.getById.mockResolvedValue(makeBonusPeriod({ status: 'FINANCE_REVIEW' }));
    const fixture = TestBed.createComponent(BonusPeriodDetailComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button'),
    ) as HTMLButtonElement[];
    const addProjectButton = buttons.find((b) => b.textContent?.includes('Add Project'));
    expect(addProjectButton?.disabled).toBe(true);
  });

  describe('Finance Entry History tab restriction', () => {
    it('hides the Finance Entry History tab from the Staffing Team', async () => {
      mockUserService.role.set('STAFFING_TEAM');
      const fixture = TestBed.createComponent(BonusPeriodDetailComponent);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const tabs = fixture.nativeElement.querySelectorAll('[role="tab"]');
      const labels = Array.from(tabs).map((el: unknown) => (el as HTMLElement).textContent?.trim());
      expect(labels).toEqual(['Client Projects', 'Internal Projects', 'Cap Override History']);
    });

    it('shows the Finance Entry History tab for Finance', async () => {
      mockUserService.role.set('FINANCE');
      const fixture = TestBed.createComponent(BonusPeriodDetailComponent);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const tabs = fixture.nativeElement.querySelectorAll('[role="tab"]');
      const labels = Array.from(tabs).map((el: unknown) => (el as HTMLElement).textContent?.trim());
      expect(labels).toContain('Finance Entry History');
    });

    it('does not activate the Finance Entry History tab via a "tab" query param for the Staffing Team', () => {
      mockUserService.role.set('STAFFING_TEAM');
      mockRoute.snapshot.queryParamMap = convertToParamMap({ tab: 'finance-history' });
      const fixture = TestBed.createComponent(BonusPeriodDetailComponent);
      fixture.detectChanges();

      expect(fixture.componentInstance['store'].activeTab()).toBe('client');
    });

    it('ignores a direct onTabSelect("finance-history") call for the Staffing Team', async () => {
      mockUserService.role.set('STAFFING_TEAM');
      const fixture = TestBed.createComponent(BonusPeriodDetailComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const loadFinanceHistorySpy = vi.spyOn(comp['store'], 'loadFinanceHistory');

      comp['onTabSelect']('finance-history');
      await fixture.whenStable();

      expect(comp['store'].activeTab()).toBe('client');
      expect(loadFinanceHistorySpy).not.toHaveBeenCalled();
    });

    it('activates the Finance Entry History tab via onTabSelect for Finance', async () => {
      mockUserService.role.set('FINANCE');
      const fixture = TestBed.createComponent(BonusPeriodDetailComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;

      comp['onTabSelect']('finance-history');
      await fixture.whenStable();

      expect(comp['store'].activeTab()).toBe('finance-history');
    });
  });

  describe('Cap Override History tab restriction', () => {
    it('hides the Cap Override History tab from Finance', async () => {
      mockUserService.role.set('FINANCE');
      const fixture = TestBed.createComponent(BonusPeriodDetailComponent);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const tabs = fixture.nativeElement.querySelectorAll('[role="tab"]');
      const labels = Array.from(tabs).map((el: unknown) => (el as HTMLElement).textContent?.trim());
      expect(labels).toEqual(['Client Projects', 'Internal Projects', 'Finance Entry History']);
    });

    it('shows the Cap Override History tab for the Staffing Team', async () => {
      mockUserService.role.set('STAFFING_TEAM');
      const fixture = TestBed.createComponent(BonusPeriodDetailComponent);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const tabs = fixture.nativeElement.querySelectorAll('[role="tab"]');
      const labels = Array.from(tabs).map((el: unknown) => (el as HTMLElement).textContent?.trim());
      expect(labels).toContain('Cap Override History');
    });

    it('does not activate the Cap Override History tab via a "tab" query param for Finance', () => {
      mockUserService.role.set('FINANCE');
      mockRoute.snapshot.queryParamMap = convertToParamMap({ tab: 'cap-history' });
      const fixture = TestBed.createComponent(BonusPeriodDetailComponent);
      fixture.detectChanges();

      expect(fixture.componentInstance['store'].activeTab()).toBe('client');
    });

    it('ignores a direct onTabSelect("cap-history") call for Finance', async () => {
      mockUserService.role.set('FINANCE');
      const fixture = TestBed.createComponent(BonusPeriodDetailComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const loadCapHistorySpy = vi.spyOn(comp['store'], 'loadCapHistory');

      comp['onTabSelect']('cap-history');
      await fixture.whenStable();

      expect(comp['store'].activeTab()).toBe('client');
      expect(loadCapHistorySpy).not.toHaveBeenCalled();
    });
  });
});
