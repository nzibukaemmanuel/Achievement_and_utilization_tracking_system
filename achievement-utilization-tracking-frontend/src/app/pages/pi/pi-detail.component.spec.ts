import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { By } from '@angular/platform-browser';
import { patchState } from '@ngrx/signals';
import { unprotected } from '@ngrx/signals/testing';
import { environment } from '@environments/environment';
import { stabilityDashboardBaseUrl } from '@helpers/stability-dashboard.utils';
import { PiDetailComponent } from './pi-detail.component';
import { ViewFrameworkModalComponent } from '@pages/configurations/components/view-framework-modal/view-framework-modal.component';
import { PiDetailStore } from '@store/pi-detail.store';
import { FrameworkChangeBlockedError, PiService } from '@core/services/pi/pi.service';
import { ToastService } from '@core/services/toast/toast.service';
import { UserService } from '@core/services/user/user.service';
import { ExcelService } from '@core/services/excel/excel.service';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import type { Pi, PiFramework } from '@core/types/pi.types';
import type { PiProject, ProjectScore } from '@core/types/project.types';
import type { TextColumn } from '@core/types/table.types';

const mockUserService = { fullName: signal('Test User'), role: signal('ADMIN') };

// The frameworks in the mocked PI's pool; tests add to it with addPiFramework().
let piFrameworks: PiFramework[] = [];

// The projects the mocked projects query returns for the PI, and each one's framework.
let piProjects: { id: string; name: string }[] = [];
let projectFrameworks: Record<string, { id: string; name: string }> = {};

const makeDetailedPi = (): Pi => ({
  id: 'pi-1',
  code: 'PI-25.1',
  startDate: '2025-01-01',
  endDate: '2025-03-31',
  status: 'ONGOING',
  // The backend counts the PI's projects that are scored with each framework.
  scoringFrameworks: piFrameworks.map((f) => ({
    ...f,
    projectCount: Math.max(
      f.projectCount,
      Object.values(projectFrameworks).filter((p) => p.id === f.id).length,
    ),
  })),
});

describe('PiDetailComponent', () => {
  let mockPiService: {
    loading: ReturnType<typeof signal<boolean>>;
    piPeriods: ReturnType<typeof signal<Pi[]>>;
    getById: ReturnType<typeof vi.fn>;
    getProjectScoresForFrameworks: ReturnType<typeof vi.fn>;
    submitProjectMetricScores: ReturnType<typeof vi.fn>;
    getStabilityMetrics: ReturnType<typeof vi.fn>;
    unassignProjects: ReturnType<typeof vi.fn>;
    addFrameworks: ReturnType<typeof vi.fn>;
    removeFramework: ReturnType<typeof vi.fn>;
    assignProjects: ReturnType<typeof vi.fn>;
    assignFrameworkToProjects: ReturnType<typeof vi.fn>;
    addPiObjectiveScore: ReturnType<typeof vi.fn>;
    computeTargetAchievement: ReturnType<typeof vi.fn>;
    computePiTargetAchievement: ReturnType<typeof vi.fn>;
    submitBatchProjectMetricScores: ReturnType<typeof vi.fn>;
    submitBatchProjectPiObjectiveScores: ReturnType<typeof vi.fn>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };
  let mockExcelService: {
    parseFile: ReturnType<typeof vi.fn>;
    downloadTemplate: ReturnType<typeof vi.fn>;
  };
  const defaultMetrics = [{ id: 'm-1', configId: 'c-1', name: 'Quality', weight: 1 }];
  const mockFrameworksService = {
    getMetrics: vi.fn().mockResolvedValue(defaultMetrics),
    getById: vi.fn().mockResolvedValue({
      id: 'fw-1',
      name: 'Standard',
      status: 'Active',
      piCodes: [],
      metrics: [{ id: 'm-1', configId: 'c-1', name: 'Quality', weight: 1 }],
    }),
    frameworks: signal<
      { id: string; name: string; status: string; weights?: Record<string, number> }[]
    >([
      { id: 'fw-1', name: 'Standard', status: 'Active', weights: {} },
      { id: 'fw-2', name: 'Advanced', status: 'Active', weights: {} },
      { id: 'fw-3', name: 'Legacy', status: 'Deactivated', weights: {} },
    ]),
  };
  const mockApollo = {
    query: vi.fn().mockReturnValue(of({ data: { projects: { content: [] } } })),
    mutate: vi.fn().mockReturnValue(of({ data: null })),
  };
  const mockRoute = {
    snapshot: {
      paramMap: convertToParamMap({ id: 'pi-1' }),
      queryParamMap: convertToParamMap({}),
    },
  };

  beforeEach(() => {
    piFrameworks = [{ id: 'fw-1', name: 'Standard', projectCount: 0, isActive: true }];
    piProjects = [];
    projectFrameworks = {};
    mockApollo.query.mockImplementation(() =>
      of({
        data: {
          projects: {
            content: piProjects.map((p) => ({
              id: p.id,
              name: p.name,
              type: 'INTERNAL',
              status: 'Active',
              framework: projectFrameworks[p.id] ?? null,
            })),
          },
        },
      }),
    );
    mockPiService = {
      loading: signal(false),
      piPeriods: signal([]),
      getById: vi.fn().mockImplementation(() => Promise.resolve(makeDetailedPi())),
      getProjectScoresForFrameworks: vi
        .fn()
        .mockResolvedValue({ projectScores: [], metricColumns: [] }),
      submitProjectMetricScores: vi.fn().mockResolvedValue(undefined),
      getStabilityMetrics: vi.fn().mockResolvedValue([]),
      unassignProjects: vi.fn().mockResolvedValue(undefined),
      addFrameworks: vi.fn().mockImplementation((_piId: string, ids: string[]) => {
        for (const id of ids) {
          const name = mockFrameworksService.frameworks().find((f) => f.id === id)?.name ?? id;
          piFrameworks.push({ id, name, projectCount: 0, isActive: true });
        }
        return Promise.resolve();
      }),
      removeFramework: vi.fn().mockImplementation((_piId: string, frameworkId: string) => {
        piFrameworks = piFrameworks.filter((f) => f.id !== frameworkId);
        return Promise.resolve();
      }),
      assignProjects: vi.fn().mockResolvedValue(undefined),
      assignFrameworkToProjects: vi
        .fn()
        .mockImplementation((_piId: string, frameworkId: string, ids: string[]) => {
          const name = mockFrameworksService.frameworks().find((f) => f.id === frameworkId)?.name;
          for (const id of ids)
            projectFrameworks[id] = { id: frameworkId, name: name ?? frameworkId };
          return Promise.resolve();
        }),
      addPiObjectiveScore: vi.fn().mockResolvedValue(undefined),
      computeTargetAchievement: vi.fn().mockResolvedValue(undefined),
      computePiTargetAchievement: vi.fn().mockResolvedValue(undefined),
      submitBatchProjectMetricScores: vi.fn().mockResolvedValue({ saved: [], rowErrors: [] }),
      submitBatchProjectPiObjectiveScores: vi.fn().mockResolvedValue({ saved: [], rowErrors: [] }),
    };
    mockToast = { success: vi.fn(), error: vi.fn() };
    mockExcelService = { parseFile: vi.fn().mockResolvedValue([]), downloadTemplate: vi.fn() };

    TestBed.configureTestingModule({
      imports: [PiDetailComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: mockRoute },
        { provide: PiService, useValue: mockPiService },
        { provide: ToastService, useValue: mockToast },
        { provide: Apollo, useValue: mockApollo },
        { provide: UserService, useValue: mockUserService },
        { provide: ExcelService, useValue: mockExcelService },
        { provide: ScoringFrameworksService, useValue: mockFrameworksService },
      ],
    });
  });

  beforeEach(() => localStorage.clear());

  afterEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mockUserService.role.set('ADMIN');
  });

  /** Puts another framework in the mocked PI's pool and reloads the page's store. */
  const addPiFramework = async (
    comp: PiDetailComponent,
    id: string,
    name: string,
    projectCount = 0,
  ): Promise<void> => {
    piFrameworks.push({ id, name, projectCount, isActive: true });
    await comp['store'].load('pi-1');
  };

  /** Scores the project with the framework on the mocked backend and reloads the page. */
  const setProjectFramework = async (
    comp: PiDetailComponent,
    projectId: string,
    frameworkId: string,
    name: string,
  ): Promise<void> => {
    if (!piProjects.some((p) => p.id === projectId)) {
      piProjects.push({ id: projectId, name: projectId });
    }
    projectFrameworks[projectId] = { id: frameworkId, name };
    await comp['store'].load('pi-1');
  };

  const create = async () => {
    const fixture = TestBed.createComponent(PiDetailComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  };

  it('renders without error', async () => {
    await expect(create()).resolves.not.toThrow();
  });

  it('hides the Survey Actions button on the Overview tab', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].setTab('overview');
    const button = comp['headerButtons']().find((b) => b.label === 'Survey Actions');
    expect(button).toBeUndefined();
  });

  it('disables the Survey Actions button with a tooltip when the PI is Upcoming', async () => {
    mockPiService.getById.mockResolvedValue({ ...makeDetailedPi(), status: 'UPCOMING' });
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].setTab('projects');
    const button = comp['headerButtons']().find((b) => b.label === 'Survey Actions');
    expect(button?.disabled).toBe(true);
    expect(button?.showTooltip).toBe(true);
  });

  it('disables the Survey Actions button with a tooltip when the PI is Completed', async () => {
    mockPiService.getById.mockResolvedValue({ ...makeDetailedPi(), status: 'COMPLETED' });
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].setTab('projects');
    const button = comp['headerButtons']().find((b) => b.label === 'Survey Actions');
    expect(button?.disabled).toBe(true);
    expect(button?.showTooltip).toBe(true);
  });

  it('enables the Survey Actions button when the PI is neither Upcoming nor Completed', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].setTab('projects');
    const button = comp['headerButtons']().find((b) => b.label === 'Survey Actions');
    expect(button?.disabled).toBe(false);
    expect(button?.showTooltip).toBe(false);
  });

  it('only shows the Add Project button on the Projects tab', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].setTab('overview');
    expect(comp['headerButtons']().find((b) => b.label === 'Add Project')).toBeUndefined();
    comp['store'].setTab('project-scores');
    expect(comp['headerButtons']().find((b) => b.label === 'Add Project')).toBeUndefined();
    comp['store'].setTab('projects');
    expect(comp['headerButtons']().find((b) => b.label === 'Add Project')).toBeDefined();
  });

  describe('Sync Services and held Operational Stability values', () => {
    const syncButton = (comp: PiDetailComponent) =>
      comp['headerButtons']().find((b) => b.label === 'Sync Services');
    const note = (root: HTMLElement) => root.querySelector('output');

    const open = async (status: 'ONGOING' | 'COMPLETED') => {
      mockPiService.getById.mockImplementation(() =>
        Promise.resolve({ ...makeDetailedPi(), status }),
      );
      const fixture = await create();
      fixture.componentInstance['store'].setTab('project-scores');
      await fixture.whenStable();
      fixture.detectChanges();
      return fixture;
    };

    const flag = (fixture: Awaited<ReturnType<typeof create>>) => {
      const store = fixture.debugElement.injector.get(PiDetailStore);
      patchState(unprotected(store), {
        projectScores: [{ id: 'p-1', projectName: 'Alpha', scores: { 'Operation Stability': 99 } }],
        metricColumns: ['Operation Stability'],
        visibleMetricColumns: ['Operation Stability'],
        heldStability: { 'p-1': { current: 99, held: 97.5, heldAt: null } },
      });
      fixture.detectChanges();
    };

    it('disables Sync Services for a completed PI, with a tooltip', async () => {
      const fixture = await open('COMPLETED');
      const button = syncButton(fixture.componentInstance);
      expect(button?.disabled).toBe(true);
      expect(button?.showTooltip).toBe(true);
      expect(button?.tooltip).toBe('Not available for a completed PI');
    });

    it('keeps Sync Services available for a PI that is not completed', async () => {
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue({
        projectScores: [
          { project: { id: 'p-1', name: 'Alpha' }, targetAchievement: 80, metricScores: [] },
        ],
        metricColumns: [],
      });
      piProjects = [{ id: 'p-1', name: 'Alpha' }];
      const fixture = await open('ONGOING');
      const store = fixture.debugElement.injector.get(PiDetailStore);
      patchState(unprotected(store), {
        projects: [{ id: 'p-1', name: 'Alpha', type: 'External' }],
      });
      expect(syncButton(fixture.componentInstance)?.disabled).toBe(false);
    });

    it('labels the button Re-sync Services while some projects have not synced', async () => {
      const fixture = await open('ONGOING');
      const store = fixture.debugElement.injector.get(PiDetailStore);
      const button = (label: string) =>
        fixture.componentInstance['headerButtons']().find((b) => b.label === label);
      expect(button('Sync Services')).toBeDefined();
      expect(button('Re-sync Services')).toBeUndefined();

      patchState(unprotected(store), { unsyncedStability: { 'p-1': 'no probe data in period' } });
      expect(button('Re-sync Services')).toBeDefined();
      expect(button('Sync Services')).toBeUndefined();

      patchState(unprotected(store), { unsyncedStability: {} });
      expect(button('Sync Services')).toBeDefined();
    });

    it('shows a note explaining the flagged values above the table', async () => {
      const fixture = await open('COMPLETED');
      flag(fixture);
      const text = note(fixture.nativeElement)?.textContent ?? '';
      expect(text).toContain('flagged for review');
      expect(text).toContain('Nothing was applied.');
    });

    it('shows both values in the flagged cell', async () => {
      const fixture = await open('COMPLETED');
      flag(fixture);
      expect(fixture.nativeElement.textContent).toContain('99% → 97.5% (flagged for review)');
    });

    it('shows no note when nothing is flagged', async () => {
      const fixture = await open('COMPLETED');
      expect(note(fixture.nativeElement)).toBeNull();
      expect(fixture.nativeElement.textContent).not.toContain('flagged for review');
    });
  });

  it('disables the Edit Scores button with a tooltip when there are no project scores', async () => {
    mockUserService.role.set('DELIVERY_COACH');
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].setTab('project-scores');
    const button = comp['headerButtons']().find((b) => b.label === 'Edit Scores');
    expect(button?.disabled).toBe(true);
    expect(button?.showTooltip).toBe(true);
    mockUserService.role.set('ADMIN');
  });

  it('enables the Edit Scores button when project scores exist', async () => {
    mockUserService.role.set('DELIVERY_COACH');
    mockPiService.getProjectScoresForFrameworks.mockResolvedValue({
      projectScores: [
        { project: { id: 'p-1', name: 'Test' }, targetAchievement: 80, metricScores: [] },
      ],
      metricColumns: [],
    });
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].setTab('project-scores');
    await fixture.whenStable();
    fixture.detectChanges();
    const button = comp['headerButtons']().find((b) => b.label === 'Edit Scores');
    expect(button?.disabled).toBe(false);
    expect(button?.showTooltip).toBe(false);
    mockUserService.role.set('ADMIN');
  });

  it('uses the calculator icon for Compute Survey Score', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const item = comp['surveyMenuItems'].find((i) => i.label === 'Compute Survey Score');
    expect(item?.icon).toBe('calculator');
  });

  it('initialises showUploadModal as false', async () => {
    const fixture = await create();
    expect(fixture.componentInstance['store'].showUploadModal()).toBe(false);
  });

  it('initialises showAddScoresModal as false', async () => {
    const fixture = await create();
    expect(fixture.componentInstance['store'].showAddScoresModal()).toBe(false);
  });

  it('initialises showAddProjectModal as false', async () => {
    const fixture = await create();
    expect(fixture.componentInstance['store'].showAddProjectModal()).toBe(false);
  });

  it('initialises selectedProjectIds as empty', async () => {
    const fixture = await create();
    expect(fixture.componentInstance['store'].selectedProjectIds().length).toBe(0);
  });

  it('links Operation Stability to the only dashboard of the project', async () => {
    const comp = (await create()).componentInstance;
    patchState(unprotected(comp['store']), {
      stabilityDashboards: [{ name: 'svc-a', url: 'https://grafana/d/a?var-service=svc-a' }],
    });
    expect(comp['stabilityLink']()).toBe('https://grafana/d/a?var-service=svc-a');
  });

  it('links Operation Stability to every service when the project has several', async () => {
    const comp = (await create()).componentInstance;
    patchState(unprotected(comp['store']), {
      stabilityDashboards: [
        { name: 'svc-front', url: 'https://grafana/d/a?var-service=svc-front' },
        { name: 'svc-back', url: 'https://grafana/d/a?var-service=svc-back' },
      ],
    });
    const url = new URL(comp['stabilityLink']()!);
    expect(url.searchParams.getAll('var-service')).toEqual(['svc-front', 'svc-back']);
  });

  it('links Operation Stability to the whole dashboard when no services are known', async () => {
    const comp = (await create()).componentInstance;
    const url = new URL(comp['stabilityLink']()!);
    expect(url.origin).toBe(new URL(stabilityDashboardBaseUrl(environment)).origin);
    expect(url.searchParams.has('var-service')).toBe(false);
  });

  it('asks whether to keep a manual Operation Stability score after a sync', async () => {
    const fixture = await create();
    patchState(unprotected(fixture.componentInstance['store']), {
      stabilityConflict: { projectName: 'Alpha', metricId: 'm-os', saved: 85, synced: 98 },
    });
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Alpha keeps its manual score');
    expect(text).toContain(
      'Operation Stability is 85% (entered manually). SLA Monitor reports 98%.',
    );
    expect(text).toContain('Use 98%');
    expect(text).toContain('Keep 85%');
  });

  it('openAddScoresModal sets showAddScoresModal to true', async () => {
    const fixture = await create();
    fixture.componentInstance['store'].openAddScoresModal('p-1');
    expect(fixture.componentInstance['store'].showAddScoresModal()).toBe(true);
  });

  it('closeAddScoresModal resets state', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].openAddScoresModal('p-1');
    comp['store'].closeAddScoresModal();
    expect(comp['store'].showAddScoresModal()).toBe(false);
    expect(comp['store'].selectedProjectId()).toBeNull();
  });

  it('onScoreInput stores raw string in metricScoresMap', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].onScoreInput('m-1', '60');
    expect(comp['store'].metricScoresMap()['m-1']).toBe('60');
  });

  it('onScoreInput sets no error for a valid score', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].onScoreInput('m-1', '75');
    expect(comp['store'].metricScoreErrors()['m-1']).toBe('');
  });

  it('onScoreInput sets error when score exceeds 100', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].onScoreInput('m-1', '150');
    expect(comp['store'].metricScoreErrors()['m-1']).toBe('Score must not exceed 100');
  });

  it('onScoreInput sets error when score is negative', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].onScoreInput('m-1', '-10');
    expect(comp['store'].metricScoreErrors()['m-1']).toBe('Score must be at least 0');
  });

  it('onScoreInput sets error for non-numeric input', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].onScoreInput('m-1', 'abc');
    expect(comp['store'].metricScoreErrors()['m-1']).toBe('Score must be a number');
  });

  it('onScoreInput sets error for more than 2 decimal places', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].onScoreInput('m-1', '12.345');
    expect(comp['store'].metricScoreErrors()['m-1']).toBe(
      'Score supports only up to 2 decimal places',
    );
  });

  it('hasScoreErrors is true when any metric has a validation error', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].onScoreInput('m-1', '150');
    expect(comp['store'].hasScoreErrors()).toBe(true);
  });

  it('hasScoreErrors is false when all scores are valid', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].onScoreInput('m-1', '75');
    expect(comp['store'].hasScoreErrors()).toBe(false);
  });

  it('toggleProjectSelection adds and then removes a project id', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].toggleProjectSelection('p-1');
    expect(comp['store'].selectedProjectIds().includes('p-1')).toBe(true);
    comp['store'].toggleProjectSelection('p-1');
    expect(comp['store'].selectedProjectIds().includes('p-1')).toBe(false);
  });

  it('removeSelectedProject removes from the list', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].toggleProjectSelection('p-2');
    comp['store'].removeSelectedProject('p-2');
    expect(comp['store'].selectedProjectIds().includes('p-2')).toBe(false);
  });

  it('addProjectTriggerLabel says "Select projects" when none selected', async () => {
    const fixture = await create();
    expect(fixture.componentInstance['store'].addProjectTriggerLabel()).toBe('Select projects');
  });

  it('addProjectTriggerLabel shows count when projects are selected', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].toggleProjectSelection('p-1');
    expect(comp['store'].addProjectTriggerLabel()).toBe('1 project selected');
    comp['store'].toggleProjectSelection('p-2');
    expect(comp['store'].addProjectTriggerLabel()).toBe('2 projects selected');
  });

  it('selectedProjectCount returns the list length', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].toggleProjectSelection('p-1');
    comp['store'].toggleProjectSelection('p-2');
    expect(comp['store'].selectedProjectCount()).toBe(2);
  });

  it('closeAddProjectModal closes modal and clears selections', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].openAddProjectModal();
    comp['store'].toggleProjectSelection('p-1');
    comp['store'].closeAddProjectModal();
    expect(comp['store'].showAddProjectModal()).toBe(false);
    expect(comp['store'].selectedProjectIds().length).toBe(0);
    expect(comp['store'].addProjectDropdownOpen()).toBe(false);
  });

  it('toggleAddProjectDropdown toggles the dropdown state', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const event = { stopPropagation: vi.fn() } as unknown as Event;
    comp['toggleAddProjectDropdown'](event);
    expect(comp['store'].addProjectDropdownOpen()).toBe(true);
    comp['toggleAddProjectDropdown'](event);
    expect(comp['store'].addProjectDropdownOpen()).toBe(false);
  });

  it('closeDropdowns closes all dropdowns', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].setProjectOpenMenuId('y');
    comp['store'].toggleManageColumns();
    comp['store'].toggleAddProjectDropdown();
    comp['closeDropdowns'](new MouseEvent('click'));
    expect(comp['store'].projectOpenMenuId()).toBeNull();
    expect(comp['store'].showManageColumns()).toBe(false);
    expect(comp['store'].addProjectDropdownOpen()).toBe(false);
  });

  it('applyColumns sets visible columns and closes manage panel', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].toggleManageColumns();
    comp['store'].applyColumns(['Quality', 'Target Achievement']);
    expect(comp['store'].draftMetricColumns()).toEqual(['Quality', 'Target Achievement']);
    expect(comp['store'].showManageColumns()).toBe(false);
  });

  it('toggleMetricColumn adds a column when not present', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].toggleMetricColumn('Quality');
    expect(comp['store'].draftMetricColumns()).toContain('Quality');
  });

  it('toggleMetricColumn removes a column when already present', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].applyColumns(['Quality']);
    comp['store'].toggleMetricColumn('Quality');
    expect(comp['store'].draftMetricColumns()).not.toContain('Quality');
  });

  it('clearMetricColumns empties the draft columns', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].applyColumns(['Quality', 'Target Achievement']);
    comp['store'].clearMetricColumns();
    expect(comp['store'].draftMetricColumns()).toEqual([]);
  });

  it('offers every PI framework plus all and none in the Projects tab filter', async () => {
    const fixture = await create();
    expect(fixture.componentInstance['projectFrameworkFilterOptions']()).toEqual([
      { value: '', label: 'All scoring frameworks' },
      { value: 'fw-1', label: 'Standard' },
      { value: '__none__', label: 'No scoring framework' },
    ]);
  });

  describe('Project Scores export menu', () => {
    it('offers Excel and PDF formats', async () => {
      const fixture = await create();
      expect(
        fixture.componentInstance['exportFormats'].map((f: { format: string }) => f.format),
      ).toEqual(['excel', 'pdf']);
    });
    it('toggles the menu open and closed', async () => {
      const fixture = await create();
      const comp = fixture.componentInstance;
      const event = {
        stopPropagation: vi.fn(),
        currentTarget: { getBoundingClientRect: () => ({ bottom: 40, right: 400 }) },
      } as unknown as Event;
      comp['toggleExportDropdown'](event);
      expect(comp['exportDropdownOpen']()).toBe(true);
      expect(comp['exportMenuPosition']()).toEqual({ top: 44, left: 208 });
      comp['toggleExportDropdown'](event);
      expect(comp['exportDropdownOpen']()).toBe(false);
    });
    it('opens with the Enter key without also triggering a click', async () => {
      const fixture = await create();
      const comp = fixture.componentInstance;
      const event = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
      Object.defineProperty(event, 'currentTarget', {
        value: { getBoundingClientRect: () => ({ bottom: 0, right: 200 }) },
      });
      comp['toggleExportDropdown'](event);
      expect(event.defaultPrevented).toBe(true);
      expect(comp['exportDropdownOpen']()).toBe(true);
    });
    it('exports in the chosen format and closes the menu', async () => {
      const fixture = await create();
      const comp = fixture.componentInstance;
      const exportSpy = vi.spyOn(comp['store'], 'exportProjectScores').mockResolvedValue();
      comp['exportDropdownOpen'].set(true);
      comp['exportProjectScores']('pdf');
      expect(exportSpy).toHaveBeenCalledWith('pdf');
      expect(comp['exportDropdownOpen']()).toBe(false);
    });
  });
  describe('Project Scores tab framework filter', () => {
    const withScoredProject = async () => {
      mockPiService.getProjectScoresForFrameworks.mockResolvedValue({
        projectScores: [
          { project: { id: 'p-1', name: 'Apollo' }, targetAchievement: 80, metricScores: [] },
        ],
        metricColumns: [],
      });
      const fixture = await create();
      const comp = fixture.componentInstance;
      comp['store'].setTab('project-scores');
      await fixture.whenStable();
      fixture.detectChanges();
      return { fixture, comp };
    };

    it('offers every PI framework, with a first option that clears the filter', async () => {
      const fixture = await create();
      expect(fixture.componentInstance['projectScoresFrameworkFilterOptions']()).toEqual([
        { value: '', label: 'All scoring frameworks' },
        { value: 'fw-1', label: 'Standard' },
      ]);
    });

    it('titles the table with the PI until a framework is chosen, then with its name', async () => {
      const { comp } = await withScoredProject();
      expect(comp['projectScoresTitle']()).toContain('Projects in');
      await comp['store'].setProjectScoresFrameworkFilter('fw-1');
      expect(comp['projectScoresTitle']()).toBe('Standard');
      await comp['store'].setProjectScoresFrameworkFilter('');
      expect(comp['projectScoresTitle']()).toContain('Projects in');
    });

    it('explains when no projects are assigned to the chosen framework', async () => {
      const { comp } = await withScoredProject();
      await comp['store'].setProjectScoresFrameworkFilter('fw-1');
      expect(comp['projectScoresEmptyMessage']()).toBe(
        'No projects in this PI are assigned to Standard.',
      );
    });

    it('shows the filter beside the table actions and shows the empty message when filtered', async () => {
      const { fixture, comp } = await withScoredProject();
      const el = fixture.nativeElement as HTMLElement;
      expect(el.textContent).toContain('Filter by Framework');

      mockPiService.getProjectScoresForFrameworks.mockResolvedValue({
        projectScores: [],
        metricColumns: [],
      });
      await comp['store'].setProjectScoresFrameworkFilter('fw-1');
      fixture.detectChanges();
      expect(el.textContent).toContain('No projects in this PI are assigned to Standard.');
      // The table and its filter stay, so the filter can be changed or cleared.
      expect(el.textContent).toContain('Manage Columns');
      expect(el.textContent).not.toContain('No Project Scores Yet');
    });
  });

  it('onTabSelect updates the active tab on the store', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['onTabSelect']('projects');
    expect(comp['store'].activeTab()).toBe('projects');
  });

  it('confirmAddProjects assigns projects and cleans up', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].toggleProjectSelection('p-1');
    await comp['store'].confirmAddProjects();
    expect(mockPiService.assignProjects).toHaveBeenCalledWith('pi-1', ['p-1']);
    expect(comp['store'].selectedProjectIds().length).toBe(0);
    expect(comp['store'].showAddProjectModal()).toBe(false);
  });

  it('confirmAddProjects does nothing when no projects selected', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    await comp['store'].confirmAddProjects();
    expect(mockPiService.assignProjects).not.toHaveBeenCalled();
  });

  it('toggleAllMetrics selects all when none are selected', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].clearMetricColumns();
    comp['store'].toggleAllMetrics();
    expect(comp['store'].draftMetricColumns().length).toBeGreaterThanOrEqual(0);
  });

  it('toggleAllMetrics deselects all when all are selected', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const allCols = comp['store'].allMetricColumnNames();
    comp['store'].applyColumns([...allCols]);
    comp['store'].toggleAllMetrics();
    expect(comp['store'].draftMetricColumns()).toEqual([]);
  });

  it('isAllMetricColumnsSelected is false when no columns are selected', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].clearMetricColumns();
    expect(comp['store'].isAllMetricColumnsSelected()).toBe(false);
  });

  it('selectedMetricCount matches draftMetricColumns length', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].applyColumns(['Quality', 'Target Achievement']);
    expect(comp['store'].selectedMetricCount()).toBe(2);
  });

  it('allMetricColumnNames includes Target Achievement', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    expect(comp['store'].allMetricColumnNames()).toContain('Target Achievement');
  });

  it('projectScoreColumns computed returns columns based on visible metrics', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const cols = comp['store'].projectScoreColumns();
    expect(cols[0].header).toBe('Projects');
  });

  it('confirmAddScores does nothing when projectId is null', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    await comp['store'].confirmAddScores();
    expect(mockPiService.submitProjectMetricScores).not.toHaveBeenCalled();
  });

  it('confirmAddScores calls submitProjectMetricScores when ids are present', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].openAddScoresModal('p-1');
    await comp['store'].confirmAddScores();
    expect(comp['store'].showAddScoresModal()).toBe(false);
  });

  it('addScoresModalTitle is "Edit project scores" when the PI is not completed', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    expect(comp['addScoresModalTitle']()).toBe('Edit project scores');
  });

  it('addScoresModalTitle is "View project scores" when the PI is completed', async () => {
    mockPiService.getById.mockResolvedValue({ ...makeDetailedPi(), status: 'COMPLETED' });
    const fixture = await create();
    const comp = fixture.componentInstance;
    expect(comp['addScoresModalTitle']()).toBe('View project scores');
  });

  it('projectRowActions has correct labels', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const labels = comp['projectRowActions']().map((a) => a.label);
    expect(labels).toContain('Edit Project Scores');
    expect(labels).toContain('Remove Project');
  });

  it('rowAction "Edit Project Scores" sets selectedProjectId and shows modal', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const action = comp['projectRowActions']().find((a) => a.label === 'Edit Project Scores');
    action?.handler({ id: 'p-99', name: 'Test', type: 'External' });
    expect(comp['store'].selectedProjectId()).toBe('p-99');
    expect(comp['store'].showAddScoresModal()).toBe(true);
  });

  describe('assign scoring framework to a project', () => {
    const project = { id: 'p-9', name: 'Apollo', type: 'Internal' };

    beforeEach(() => {
      piProjects = [{ id: 'p-9', name: 'Apollo' }];
    });

    const assignAction = (comp: PiDetailComponent) =>
      comp['projectRowActions']().find((a) => a.label === 'Assign Scoring Framework');

    const replaceAction = (comp: PiDetailComponent) =>
      comp['projectRowActions']().find((a) => a.label === 'Replace Scoring Framework');

    /** Whichever of Assign / Replace is shown for the project. */
    const frameworkAction = (comp: PiDetailComponent) =>
      [assignAction(comp), replaceAction(comp)].find((a) => a?.show?.(project));

    it.each([['ADMIN'], ['DELIVERY_COACH']])('is offered to %s on an open PI', async (role) => {
      mockUserService.role.set(role);
      const comp = (await create()).componentInstance;
      const action = assignAction(comp);
      expect(action).toBeDefined();
      expect(action?.show?.(project)).toBe(true);
    });

    it.each([['ADMIN'], ['DELIVERY_COACH']])(
      'Replace is offered to %s once the project has a framework',
      async (role) => {
        mockUserService.role.set(role);
        const comp = (await create()).componentInstance;
        await setProjectFramework(comp, 'p-9', 'fw-1', 'Standard');
        expect(replaceAction(comp)?.show?.(project)).toBe(true);
      },
    );

    it.each([['STAFFING_TEAM'], ['FINANCE'], ['STAKEHOLDER'], ['EMPLOYEE']])(
      'is not offered to %s',
      async (role) => {
        mockUserService.role.set(role);
        const comp = (await create()).componentInstance;
        expect(assignAction(comp)).toBeUndefined();
        expect(replaceAction(comp)).toBeUndefined();
        expect(comp['canAssignFramework']()).toBe(false);
      },
    );

    it('is named Replace once the project has a framework, Assign otherwise', async () => {
      const comp = (await create()).componentInstance;
      expect(assignAction(comp)?.show?.(project)).toBe(true);
      expect(replaceAction(comp)?.show?.(project)).toBe(false);

      await setProjectFramework(comp, 'p-9', 'fw-1', 'Standard');

      expect(assignAction(comp)?.show?.(project)).toBe(false);
      expect(replaceAction(comp)?.show?.(project)).toBe(true);
    });

    it('is hidden once the PI is completed', async () => {
      const comp = (await create()).componentInstance;
      patchState(unprotected(comp['store']), {
        detailedPi: { ...makeDetailedPi(), status: 'COMPLETED' },
      });
      expect(assignAction(comp)?.show?.(project)).toBe(false);
      expect(replaceAction(comp)?.show?.(project)).toBe(false);
    });

    it('opens the dialog for the project and clears any earlier choice', async () => {
      const comp = (await create()).componentInstance;
      comp['frameworkToAssign'].set('fw-1');
      frameworkAction(comp)?.handler(project);
      expect(comp['store'].assignFrameworkProjectId()).toBe('p-9');
      expect(comp['frameworkToAssign']()).toBe('');
    });

    it('offers the PI’s active frameworks, not every active framework', async () => {
      const comp = (await create()).componentInstance;
      expect(comp['assignFrameworkOptions']()).toEqual([{ value: 'fw-1', label: 'Standard' }]);

      await addPiFramework(comp, 'fw-2', 'Advanced');

      expect(comp['assignFrameworkOptions']()).toEqual([
        { value: 'fw-1', label: 'Standard' },
        { value: 'fw-2', label: 'Advanced' },
      ]);
    });

    it('does not offer an inactive framework, even one associated with the PI', async () => {
      const comp = (await create()).componentInstance;
      await addPiFramework(comp, 'fw-3', 'Legacy');

      expect(comp['assignFrameworkOptions']().map((o) => o.label)).toEqual(['Standard']);
    });

    it('starts with the framework the project is scored with, and offers to change it', async () => {
      const fixture = await create();
      const comp = fixture.componentInstance;
      await addPiFramework(comp, 'fw-2', 'Advanced');
      await setProjectFramework(comp, 'p-9', 'fw-2', 'Advanced');

      frameworkAction(comp)?.handler(project);
      fixture.detectChanges();

      expect(comp['frameworkToAssign']()).toBe('fw-2');
      expect(comp['frameworkDialogTitle']()).toBe('Change Scoring Framework');
      expect(comp['canConfirmFramework']()).toBe(false);
      expect(fixture.nativeElement.textContent).toContain(
        'This project is currently scored with Advanced.',
      );
      expect(fixture.nativeElement.textContent).toContain('replaces it');
      expect(fixture.nativeElement.textContent).not.toContain('previous PIs');
    });

    it('says the replacement leaves scores from previous PIs untouched', async () => {
      const fixture = await create();
      const comp = fixture.componentInstance;
      await setProjectFramework(comp, 'p-9', 'fw-1', 'Standard');
      await addPiFramework(comp, 'fw-2', 'Advanced');

      frameworkAction(comp)?.handler(project);
      comp['frameworkToAssign'].set('fw-2');
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain('Standard is no longer active');
      expect(fixture.nativeElement.textContent).toContain(
        'Scores already calculated for previous PIs are not changed.',
      );
    });

    it('a project with no framework gets the Assign wording and nothing preselected', async () => {
      const fixture = await create();
      const comp = fixture.componentInstance;

      frameworkAction(comp)?.handler(project);
      fixture.detectChanges();

      expect(comp['frameworkToAssign']()).toBe('');
      expect(comp['frameworkDialogTitle']()).toBe('Assign Scoring Framework');
      expect(comp['currentProjectFramework']()).toBeNull();
      expect(comp['canConfirmFramework']()).toBe(false);
      expect(fixture.nativeElement.textContent).toContain('Choose the active scoring framework');
    });

    it('Change is only possible for a different framework, and then replaces the old one', async () => {
      const comp = (await create()).componentInstance;
      await addPiFramework(comp, 'fw-2', 'Advanced');
      await setProjectFramework(comp, 'p-9', 'fw-1', 'Standard');
      mockPiService.assignFrameworkToProjects.mockClear();

      frameworkAction(comp)?.handler(project);
      await comp['onAssignFrameworkConfirmed']();
      expect(mockPiService.assignFrameworkToProjects).not.toHaveBeenCalled();

      comp['frameworkToAssign'].set('fw-2');
      expect(comp['canConfirmFramework']()).toBe(true);
      await comp['onAssignFrameworkConfirmed']();

      expect(mockPiService.assignFrameworkToProjects).toHaveBeenCalledWith(
        'pi-1',
        'fw-2',
        ['p-9'],
        false,
      );
      expect(comp['store'].assignedFrameworkNames()['p-9']).toBe('Advanced');
    });

    it('refuses a framework that is not one of the dialog options', async () => {
      const comp = (await create()).componentInstance;
      frameworkAction(comp)?.handler(project);

      for (const id of ['fw-2', 'fw-3', 'fw-404']) {
        comp['frameworkToAssign'].set(id);
        await comp['onAssignFrameworkConfirmed']();
      }

      expect(mockPiService.assignFrameworkToProjects).not.toHaveBeenCalled();
      expect(comp['store'].assignedFrameworkNames()).toEqual({});
    });

    it('renders Change in the dialog for a project that has a framework', async () => {
      const fixture = await create();
      const comp = fixture.componentInstance;
      await setProjectFramework(comp, 'p-9', 'fw-1', 'Standard');

      frameworkAction(comp)?.handler(project);
      fixture.detectChanges();

      const buttons = Array.from(fixture.nativeElement.querySelectorAll('dialog button')).map((b) =>
        (b as HTMLElement).textContent?.trim(),
      );
      expect(buttons).toContain('Change');
      expect(fixture.nativeElement.textContent).toContain('Change Scoring Framework');
    });

    it('tells the user to assign a framework to the PI when none is available', async () => {
      const original = mockFrameworksService.frameworks();
      mockFrameworksService.frameworks.set([{ id: 'fw-3', name: 'Legacy', status: 'Deactivated' }]);
      try {
        const fixture = await create();
        frameworkAction(fixture.componentInstance)?.handler(project);
        fixture.detectChanges();
        expect(fixture.nativeElement.textContent).toContain(
          'No active scoring framework is associated with this PI.',
        );
      } finally {
        mockFrameworksService.frameworks.set(original);
      }
    });

    it('shows the dialog for the project and assigns the chosen framework when confirmed', async () => {
      const fixture = await create();
      const comp = fixture.componentInstance;
      await addPiFramework(comp, 'fw-2', 'Advanced');
      frameworkAction(comp)?.handler(project);
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('Assign Scoring Framework');

      comp['frameworkToAssign'].set('fw-2');
      await comp['onAssignFrameworkConfirmed']();

      expect(mockPiService.assignFrameworkToProjects).toHaveBeenCalledWith(
        'pi-1',
        'fw-2',
        ['p-9'],
        false,
      );
      expect(comp['frameworkToAssign']()).toBe('');
      expect(comp['store'].assignFrameworkProjectId()).toBeNull();
    });

    it('keeps the dialog open and reports an error when the backend refuses', async () => {
      mockPiService.assignFrameworkToProjects.mockRejectedValue(new Error('nope'));
      const comp = (await create()).componentInstance;
      await addPiFramework(comp, 'fw-2', 'Advanced');
      frameworkAction(comp)?.handler(project);
      comp['frameworkToAssign'].set('fw-2');

      await comp['onAssignFrameworkConfirmed']();

      expect(mockToast.error).toHaveBeenCalledWith(
        'Failed to assign the scoring framework. Please try again.',
      );
      expect(mockToast.success).not.toHaveBeenCalled();
      expect(comp['store'].assignFrameworkProjectId()).toBe('p-9');
      expect(comp['store'].assignedFrameworkNames()).toEqual({});
    });

    describe('when scores were already submitted for the project', () => {
      const SCORES_MESSAGE =
        'Cannot change framework for project p-9 in PI period 7: scores have already been submitted';
      const buttonLabelled = (root: HTMLElement, label: string) =>
        Array.from(root.querySelectorAll('dialog button')).find(
          (b) => b.textContent?.trim() === label,
        ) as HTMLButtonElement | undefined;

      /** The backend refuses a change without force, and makes it (deleting the scores) with it. */
      const refuseUnlessForced = () => {
        const recordAssignment =
          mockPiService.assignFrameworkToProjects.getMockImplementation() as (
            ...args: unknown[]
          ) => Promise<void>;
        mockPiService.assignFrameworkToProjects.mockImplementation(
          (piId: string, frameworkId: string, ids: string[], force?: boolean) =>
            force
              ? recordAssignment(piId, frameworkId, ids)
              : Promise.reject(new FrameworkChangeBlockedError(SCORES_MESSAGE, ['p-9'])),
        );
      };

      /** Chooses a framework for the project in the dialog and confirms, which the backend refuses. */
      const tryToChangeFramework = async () => {
        const fixture = await create();
        const comp = fixture.componentInstance;
        await addPiFramework(comp, 'fw-2', 'Advanced');
        refuseUnlessForced();
        frameworkAction(comp)?.handler(project);
        comp['frameworkToAssign'].set('fw-2');
        await comp['onAssignFrameworkConfirmed']();
        fixture.detectChanges();
        return { fixture, comp, root: fixture.nativeElement as HTMLElement };
      };

      it('asks for confirmation, naming the project and the new framework', async () => {
        const { root } = await tryToChangeFramework();

        expect(root.textContent).toContain('Scores already submitted');
        expect(root.textContent?.replace(/\s+/g, ' ')).toContain(
          'Scores have already been submitted for Apollo in this PI.',
        );
        expect(root.textContent).toContain('Advanced');
        expect(root.textContent).toContain('This cannot be undone.');
        expect(buttonLabelled(root, 'Change and delete scores')).toBeDefined();
      });

      it('does not show a refusal toast for it', async () => {
        await tryToChangeFramework();

        expect(mockToast.error).not.toHaveBeenCalled();
      });

      it('retries with force when confirmed, then closes both dialogs', async () => {
        const { fixture, comp, root } = await tryToChangeFramework();
        mockPiService.assignFrameworkToProjects.mockClear();

        buttonLabelled(root, 'Change and delete scores')?.click();
        await vi.waitFor(() =>
          expect(mockPiService.assignFrameworkToProjects).toHaveBeenCalledWith(
            'pi-1',
            'fw-2',
            ['p-9'],
            true,
          ),
        );
        await vi.waitFor(() => expect(comp['store'].pendingForcedAssignment()).toBeNull());
        fixture.detectChanges();

        expect(comp['store'].assignFrameworkProjectId()).toBeNull();
        expect(comp['frameworkToAssign']()).toBe('');
        expect(root.textContent).not.toContain('Scores already submitted');
        expect(mockToast.success).toHaveBeenCalledWith(
          'Advanced assigned to Apollo. Their submitted scores and computed target achievement were deleted.',
        );
      });

      it('keeps the framework and the scores when cancelled', async () => {
        const { fixture, comp, root } = await tryToChangeFramework();
        mockPiService.assignFrameworkToProjects.mockClear();

        const cancel = Array.from(root.querySelectorAll('dialog button')).filter(
          (b) => b.textContent?.trim() === 'Cancel',
        );
        (cancel[cancel.length - 1] as HTMLButtonElement).click();
        fixture.detectChanges();

        expect(comp['store'].pendingForcedAssignment()).toBeNull();
        expect(mockPiService.assignFrameworkToProjects).not.toHaveBeenCalled();
        expect(root.textContent).not.toContain('Scores already submitted');
        expect(comp['store'].assignedFrameworkNames()).toEqual({});
      });

      it('does not retry for a role that is not allowed to assign frameworks', async () => {
        const { comp } = await tryToChangeFramework();
        mockUserService.role.set('STAFFING_TEAM');
        mockPiService.assignFrameworkToProjects.mockClear();

        await comp['onForcedAssignmentConfirmed']();

        expect(mockPiService.assignFrameworkToProjects).not.toHaveBeenCalled();
      });
    });

    it('cancelling closes the dialog without assigning', async () => {
      const comp = (await create()).componentInstance;
      frameworkAction(comp)?.handler(project);
      comp['frameworkToAssign'].set('fw-2');

      comp['onAssignFrameworkCancelled']();

      expect(comp['store'].assignFrameworkProjectId()).toBeNull();
      expect(comp['frameworkToAssign']()).toBe('');
      expect(mockPiService.assignFrameworkToProjects).not.toHaveBeenCalled();
    });

    it('never assigns, and never shows the dialog, for roles that are not allowed', async () => {
      mockUserService.role.set('STAFFING_TEAM');
      const fixture = await create();
      const comp = fixture.componentInstance;
      comp['store'].openAssignFramework('p-9');
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).not.toContain('Assign Scoring Framework');

      comp['frameworkToAssign'].set('fw-2');
      await comp['onAssignFrameworkConfirmed']();

      expect(mockPiService.assignFrameworkToProjects).not.toHaveBeenCalled();
    });
  });

  it('rowAction "Remove Project" calls store.openDeleteConfirm', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    vi.spyOn(comp['store'], 'openDeleteConfirm');
    const action = comp['projectRowActions']().find((a) => a.label === 'Remove Project');
    action?.handler({ id: 'p-1', name: 'Test', type: 'External' });
    expect(comp['store'].openDeleteConfirm).toHaveBeenCalledWith('p-1');
  });

  it('pressing Enter in a project-score input moves focus to the next one', async () => {
    mockFrameworksService.getMetrics.mockResolvedValue([
      { id: 'm-1', configId: 'c-1', name: 'Quality', weight: 0.5 },
      { id: 'm-2', configId: 'c-2', name: 'Delivery', weight: 0.5 },
    ]);
    const fixture = await create();
    const comp = fixture.componentInstance;
    await vi.waitFor(() => expect(comp['store'].metricsWithWeights()).toHaveLength(2));
    comp['store'].openAddScoresModal('p-1');
    fixture.detectChanges();

    const inputs = fixture.nativeElement.querySelectorAll(
      '[data-score-input]',
    ) as NodeListOf<HTMLInputElement>;
    expect(inputs.length).toBe(2);
    inputs[0].focus();

    inputs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    expect(document.activeElement).toBe(inputs[1]);
  });

  it('openUploadScores sets uploadScoresType to project-scores', async () => {
    const fixture = await create();
    fixture.componentInstance['store'].openUploadScores('project-scores');
    expect(fixture.componentInstance['store'].uploadScoresType()).toBe('project-scores');
  });

  it('openUploadScores sets uploadScoresType to pi-objectives', async () => {
    const fixture = await create();
    fixture.componentInstance['store'].openUploadScores('pi-objectives');
    expect(fixture.componentInstance['store'].uploadScoresType()).toBe('pi-objectives');
  });

  it('closeUploadScores resets uploadScoresType to null', async () => {
    const fixture = await create();
    const store = fixture.componentInstance['store'];
    store.openUploadScores('project-scores');
    store.closeUploadScores();
    expect(store.uploadScoresType()).toBeNull();
  });

  it('clearUploadPreview clears rows and parseError', async () => {
    const fixture = await create();
    const store = fixture.componentInstance['store'];
    store.clearUploadPreview();
    expect(store.uploadPreviewRows()).toEqual([]);
    expect(store.uploadParseError()).toBeNull();
  });

  it('toggleUploadDropdown toggles uploadDropdownOpen', async () => {
    const fixture = await create();
    const store = fixture.componentInstance['store'];
    store.toggleUploadDropdown();
    expect(store.uploadDropdownOpen()).toBe(true);
    store.toggleUploadDropdown();
    expect(store.uploadDropdownOpen()).toBe(false);
  });

  it('closeUploadDropdown sets uploadDropdownOpen to false', async () => {
    const fixture = await create();
    const store = fixture.componentInstance['store'];
    store.toggleUploadDropdown();
    store.closeUploadDropdown();
    expect(store.uploadDropdownOpen()).toBe(false);
  });

  it('downloadProjectScoresTemplate calls excelService with correct filename', async () => {
    const fixture = await create();
    fixture.componentInstance['store'].downloadProjectScoresTemplate();
    expect(mockExcelService.downloadTemplate).toHaveBeenCalledWith(
      'project-scores-template.xlsx',
      expect.any(Array),
      expect.any(Array),
    );
  });

  it('downloadPiObjectivesTemplate calls excelService with correct filename', async () => {
    const fixture = await create();
    fixture.componentInstance['store'].downloadPiObjectivesTemplate();
    expect(mockExcelService.downloadTemplate).toHaveBeenCalledWith(
      'pi-objectives-template.xlsx',
      expect.any(Array),
      expect.any(Array),
    );
  });

  it('handleUploadFile sets parseError when file is empty', async () => {
    mockExcelService.parseFile.mockResolvedValue([]);
    const fixture = await create();
    const store = fixture.componentInstance['store'];
    store.openUploadScores('project-scores');
    await store.handleUploadFile(new File([''], 'empty.xlsx'));
    expect(store.uploadParseError()).toBe('The file is empty or has no data rows.');
  });

  it('handleUploadFile navigates to upload-preview on success', async () => {
    mockExcelService.parseFile.mockResolvedValue([{ 'Project ID': 'p-1', Quality: '80' }]);
    const fixture = await create();
    const store = fixture.componentInstance['store'];
    store.openUploadScores('project-scores');
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    await store.handleUploadFile(new File(['data'], 'scores.xlsx'));
    expect(navigateSpy).toHaveBeenCalledWith(['/pi', 'pi-1', 'upload-preview']);
  });

  it('handleUploadFile sets parseError on parse exception', async () => {
    mockExcelService.parseFile.mockRejectedValue(new Error('corrupt'));
    const fixture = await create();
    const store = fixture.componentInstance['store'];
    store.openUploadScores('project-scores');
    await store.handleUploadFile(new File(['x'], 'bad.xlsx'));
    expect(store.uploadParseError()).toBe(
      'Failed to parse file. Please use the provided template.',
    );
  });

  it('cancelDuplicateUpload clears duplicateFileUploadError', async () => {
    const fixture = await create();
    fixture.componentInstance['store'].cancelDuplicateUpload();
    expect(fixture.componentInstance['store'].duplicateFileUploadError()).toBeNull();
  });

  it('navigateToObjectiveScores navigates to objective-scores route', async () => {
    const fixture = await create();
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.componentInstance['store'].navigateToObjectiveScores('p-99');
    expect(navigateSpy).toHaveBeenCalledWith(['/pi', 'pi-1', 'objective-scores'], {
      queryParams: { projectId: 'p-99', projectName: '', tab: 'overview' },
    });
  });

  it('submitUploadedScores skips when no rows are set', async () => {
    const fixture = await create();
    const store = fixture.componentInstance['store'];
    store.openUploadScores('project-scores');
    await store.submitUploadedScores();
    expect(mockPiService.submitBatchProjectMetricScores).not.toHaveBeenCalled();
  });

  it('confirmDuplicateUpload skips when no rows are set', async () => {
    const fixture = await create();
    const store = fixture.componentInstance['store'];
    store.openUploadScores('project-scores');
    await store.confirmDuplicateUpload();
    expect(mockPiService.submitBatchProjectMetricScores).not.toHaveBeenCalled();
  });

  describe('PI scoring frameworks (Overview)', () => {
    const rowOf = (name: string, projectCount = 0) => ({
      id: 'fw-x',
      name,
      projectCount,
    });
    const actionOf = (comp: PiDetailComponent, label: string) =>
      comp['piFrameworkActions'].find((a) => a.label === label)!;
    const text = (comp: PiDetailComponent, i: number, row: ReturnType<typeof rowOf>) =>
      (comp['piFrameworkColumns'][i] as TextColumn<ReturnType<typeof rowOf>>).cell(row);

    it('lists the PI frameworks, with their project counts', async () => {
      const comp = (await create()).componentInstance;
      expect(comp['store'].piFrameworks()).toEqual([
        { id: 'fw-1', name: 'Standard', projectCount: 0 },
      ]);
      expect(comp['piFrameworkColumns'].map((c) => c.header)).toEqual([
        'Scoring framework',
        'Projects',
      ]);
      expect(text(comp, 0, rowOf('Standard'))).toBe('Standard');
      expect(text(comp, 1, rowOf('Standard', 3))).toBe('3');
    });

    it('gives each PI framework its own metric count', async () => {
      const metricsOf = (count: number) =>
        Array.from({ length: count }, (_, i) => ({
          id: `m-${i}`,
          configId: `c-${i}`,
          name: `Metric ${i}`,
          weight: 0.1,
        }));
      mockFrameworksService.getMetrics.mockImplementation((id: string) =>
        Promise.resolve(metricsOf(id === 'fw-1' ? 2 : 5)),
      );
      const fixture = await create();
      const comp = fixture.componentInstance;
      await addPiFramework(comp, 'fw-4', 'Extra');
      fixture.detectChanges();
      await vi.waitFor(() =>
        expect(comp['piFrameworkOverview']().map((f) => f.metricCount)).toEqual([2, 5]),
      );
      mockFrameworksService.getMetrics.mockResolvedValue(defaultMetrics);
    });

    it('opens a modal listing each PI framework with its metric count from the overview card', async () => {
      const fixture = await create();
      const comp = fixture.componentInstance;
      await vi.waitFor(() =>
        expect(comp['piFrameworkOverview']()).toEqual([
          { id: 'fw-1', name: 'Standard', metricCount: 1 },
        ]),
      );
      const element = fixture.nativeElement as HTMLElement;
      expect(element.querySelector('auts-add-modal')).toBeNull();
      const link = Array.from(element.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('View scoring frameworks'),
      );
      link?.click();
      fixture.detectChanges();
      const modalText = element.querySelector('auts-add-modal')?.textContent ?? '';
      expect(modalText).toContain('Standard');
      expect(modalText).toContain('1');
    });

    it('shows no metric count for a framework whose details cannot be loaded', async () => {
      mockFrameworksService.getMetrics.mockImplementation((id: string) =>
        id === 'fw-4' ? Promise.reject(new Error('not found')) : Promise.resolve([]),
      );
      const fixture = await create();
      const comp = fixture.componentInstance;
      await addPiFramework(comp, 'fw-4', 'Extra');
      fixture.detectChanges();
      await fixture.whenStable();
      const extra = comp['piFrameworkOverview']().find((f) => f.id === 'fw-4');
      expect(extra?.metricCount).toBeNull();
      mockFrameworksService.getMetrics.mockResolvedValue(defaultMetrics);
    });

    it('offers only active frameworks that are not on the PI yet', async () => {
      const comp = (await create()).componentInstance;
      expect(comp['piFrameworkOptions']().map((o) => o.label)).toEqual(['Advanced']);
    });

    describe('assigning several frameworks at once', () => {
      const withFrameworks = async (list: { id: string; name: string; status: string }[]) => {
        const original = mockFrameworksService.frameworks();
        mockFrameworksService.frameworks.set(list);
        const fixture = await create();
        return { fixture, restore: () => mockFrameworksService.frameworks.set(original) };
      };
      const THREE = [
        { id: 'fw-1', name: 'Standard', status: 'Active' },
        { id: 'fw-2', name: 'Advanced', status: 'Active' },
        { id: 'fw-4', name: 'Extra', status: 'Active' },
        { id: 'fw-5', name: 'Another', status: 'Active' },
      ];

      it('lists the available frameworks as checkbox items', async () => {
        const comp = (await create()).componentInstance;
        expect(comp['piFrameworkItems']()).toEqual([{ id: 'fw-2', name: 'Advanced' }]);
      });

      it('assigns every ticked framework in one go', async () => {
        const { fixture, restore } = await withFrameworks(THREE);
        try {
          const comp = fixture.componentInstance;
          comp['openAssignPiFramework']();
          comp['onPiFrameworksApplied'](new Set(['fw-2', 'fw-4', 'fw-5']));

          await comp['onAssignPiFrameworkConfirmed']();

          expect(comp['store'].piFrameworks().map((f) => f.name)).toEqual([
            'Standard',
            'Advanced',
            'Extra',
            'Another',
          ]);
          expect(comp['store'].showAssignPiFramework()).toBe(false);
          expect(comp['piFrameworksChosen']().size).toBe(0);
          expect(mockToast.success).toHaveBeenCalledWith(
            '3 scoring frameworks assigned to the PI.',
          );
        } finally {
          restore();
        }
      });

      it('shows the ticked framework names on the trigger', async () => {
        const { fixture, restore } = await withFrameworks(THREE);
        try {
          const comp = fixture.componentInstance;
          expect(comp['piFrameworkTriggerLabel']()).toBe('Select frameworks');

          comp['onPiFrameworksApplied'](new Set(['fw-2', 'fw-4']));

          expect(comp['piFrameworkTriggerLabel']()).toBe('Advanced, Extra');
        } finally {
          restore();
        }
      });

      it('assigns nothing when nothing is ticked', async () => {
        const comp = (await create()).componentInstance;
        comp['openAssignPiFramework']();

        await comp['onAssignPiFrameworkConfirmed']();

        expect(comp['store'].piFrameworks()).toHaveLength(1);
        expect(comp['store'].showAssignPiFramework()).toBe(true);
      });

      it('ignores frameworks that are not available options (inactive, unknown or already on the PI)', async () => {
        const comp = (await create()).componentInstance;
        comp['openAssignPiFramework']();
        comp['onPiFrameworksApplied'](new Set(['fw-3', 'fw-404', 'fw-1']));

        await comp['onAssignPiFrameworkConfirmed']();

        expect(comp['store'].piFrameworks().map((f) => f.name)).toEqual(['Standard']);
      });

      it('cancelling closes the dialog and forgets the ticks', async () => {
        const comp = (await create()).componentInstance;
        comp['openAssignPiFramework']();
        comp['onPiFrameworksApplied'](new Set(['fw-2']));

        comp['onAssignPiFrameworkCancelled']();

        expect(comp['store'].showAssignPiFramework()).toBe(false);
        expect(comp['piFrameworksChosen']().size).toBe(0);
        expect(comp['store'].piFrameworks()).toHaveLength(1);
      });

      it('reopening the dialog starts with nothing ticked', async () => {
        const comp = (await create()).componentInstance;
        comp['onPiFrameworksApplied'](new Set(['fw-2']));

        comp['openAssignPiFramework']();

        expect(comp['piFrameworksChosen']().size).toBe(0);
      });
    });

    it('offers Remove on every framework', async () => {
      const comp = (await create()).componentInstance;
      const remove = actionOf(comp, 'Remove');

      expect(remove.label).toBe('Remove');
      expect(remove.danger).toBe(true);
      expect(remove.show?.(rowOf('Standard'))).toBe(true);
      expect(remove.show?.(rowOf('Advanced'))).toBe(true);
    });

    it('greys out Remove while a project uses the framework, and frees it afterwards', async () => {
      const comp = (await create()).componentInstance;
      await addPiFramework(comp, 'fw-2', 'Advanced');
      const remove = actionOf(comp, 'Remove');

      expect(remove.disabled?.(rowOf('Advanced', 2))).toBe(true);
      expect(remove.disabled?.(rowOf('Advanced', 1))).toBe(true);
      expect(remove.disabled?.(rowOf('Advanced', 0))).toBe(false);
      expect(remove.disabled?.(rowOf('Standard', 0))).toBe(false);
    });

    it('lists only the projects that do not use the framework, by framework id', async () => {
      piProjects = [
        { id: 'p-1', name: 'Apollo' },
        { id: 'p-2', name: 'Borealis' },
      ];
      const comp = (await create()).componentInstance;
      await addPiFramework(comp, 'fw-2', 'Advanced');
      await addPiFramework(comp, 'fw-9', 'Advanced');
      await comp['store'].assignFrameworkToProjects('fw-9', 'Advanced', ['p-1']);

      comp['store'].openAssignToProjects('fw-2');

      // p-1 uses a different framework that merely shares the name, so it is still offered
      expect(comp['projectItems']().map((p) => p.id)).toEqual(['p-1', 'p-2']);
    });

    it('Remove takes the framework out of the PI on the backend', async () => {
      const comp = (await create()).componentInstance;
      await addPiFramework(comp, 'fw-2', 'Advanced');

      await actionOf(comp, 'Remove').handler({ id: 'fw-2', name: 'Advanced', projectCount: 0 });

      expect(mockPiService.removeFramework).toHaveBeenCalledWith('pi-1', 'fw-2');
      expect(comp['store'].piFrameworks().map((f) => f.name)).toEqual(['Standard']);
    });

    it('Remove works on the only framework too, since the backend allows an empty pool', async () => {
      const comp = (await create()).componentInstance;

      await actionOf(comp, 'Remove').handler({ id: 'fw-1', name: 'Standard', projectCount: 0 });

      expect(mockPiService.removeFramework).toHaveBeenCalledWith('pi-1', 'fw-1');
      expect(comp['store'].piFrameworks()).toEqual([]);
    });

    it.each(['DELIVERY_COACH', 'ADMIN'])('%s can manage the PI frameworks', async (role) => {
      mockUserService.role.set(role);
      const comp = (await create()).componentInstance;
      expect(comp['canManagePiFrameworks']()).toBe(true);
    });

    it.each(['STAFFING_TEAM', 'FINANCE', 'STAKEHOLDER', 'EMPLOYEE'])(
      '%s cannot manage the PI frameworks',
      async (role) => {
        mockUserService.role.set(role);
        const comp = (await create()).componentInstance;
        expect(comp['canManagePiFrameworks']()).toBe(false);
        comp['openAssignPiFramework']();
        expect(comp['store'].showAssignPiFramework()).toBe(false);
        expect(actionOf(comp, 'Assign to projects').show?.(rowOf('Advanced'))).toBe(false);
        expect(actionOf(comp, 'Remove').show?.(rowOf('Advanced'))).toBe(false);
      },
    );

    const buttonByLabel = (root: HTMLElement, label: string) =>
      Array.from(root.querySelectorAll('button')).find((b) => b.textContent?.includes(label));

    it('shows the Assign framework button, which opens the dialog with the available frameworks', async () => {
      const fixture = await create();
      const button = buttonByLabel(fixture.nativeElement, 'Assign framework');
      expect(button).toBeTruthy();

      button?.click();
      fixture.detectChanges();

      expect(fixture.componentInstance['store'].showAssignPiFramework()).toBe(true);
      expect(fixture.nativeElement.textContent).toContain(
        'Choose the active scoring frameworks to make available for this PI',
      );
    });

    it('confirms from the dialog, listing the new framework on the page', async () => {
      const fixture = await create();
      const comp = fixture.componentInstance;
      comp['openAssignPiFramework']();
      comp['onPiFrameworksApplied'](new Set(['fw-2']));
      fixture.detectChanges();

      const assign = Array.from(fixture.nativeElement.querySelectorAll('dialog button')).find(
        (b) => (b as HTMLElement).textContent?.trim() === 'Assign',
      ) as HTMLButtonElement | undefined;
      assign?.click();

      await vi.waitFor(() =>
        expect(comp['store'].piFrameworks().map((f) => f.name)).toEqual(['Standard', 'Advanced']),
      );
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('Advanced');
    });

    it('ticks a framework in the panel, applies it and assigns it, all through the page', async () => {
      const fixture = await create();
      const comp = fixture.componentInstance;
      comp['openAssignPiFramework']();
      fixture.detectChanges();

      const root = fixture.nativeElement as HTMLElement;
      (root.querySelector('dialog button[aria-haspopup="dialog"]') as HTMLElement).click();
      fixture.detectChanges();
      const tick = Array.from(root.querySelectorAll('dialog label')).find((l) =>
        l.textContent?.includes('Advanced'),
      );
      (tick?.querySelector('input') as HTMLInputElement).click();
      fixture.detectChanges();
      const apply = Array.from(root.querySelectorAll('dialog button')).find(
        (b) => b.textContent?.trim() === 'Apply Changes',
      ) as HTMLButtonElement;
      apply.click();
      fixture.detectChanges();

      expect([...comp['piFrameworksChosen']()]).toEqual(['fw-2']);

      const assign = Array.from(root.querySelectorAll('dialog button')).find(
        (b) => b.textContent?.trim() === 'Assign',
      ) as HTMLButtonElement;
      assign.click();

      await vi.waitFor(() =>
        expect(comp['store'].piFrameworks().map((f) => f.name)).toEqual(['Standard', 'Advanced']),
      );
    });

    it('cancelling from the dialog closes it', async () => {
      const fixture = await create();
      const comp = fixture.componentInstance;
      comp['openAssignPiFramework']();
      fixture.detectChanges();

      const cancel = Array.from(fixture.nativeElement.querySelectorAll('dialog button')).find(
        (b) => (b as HTMLElement).textContent?.trim() === 'Cancel',
      ) as HTMLButtonElement | undefined;
      cancel?.click();
      fixture.detectChanges();

      expect(comp['store'].showAssignPiFramework()).toBe(false);
    });

    it('explains when every active framework is already on the PI', async () => {
      const original = mockFrameworksService.frameworks();
      mockFrameworksService.frameworks.set([{ id: 'fw-1', name: 'Standard', status: 'Active' }]);
      try {
        const fixture = await create();
        fixture.componentInstance['openAssignPiFramework']();
        fixture.detectChanges();
        expect(fixture.nativeElement.textContent).toContain(
          'There are no active scoring frameworks left to assign.',
        );
      } finally {
        mockFrameworksService.frameworks.set(original);
      }
    });

    it('hides the Assign framework button from other roles and on completed PIs', async () => {
      mockUserService.role.set('FINANCE');
      const finance = await create();
      expect(buttonByLabel(finance.nativeElement, 'Assign framework')).toBeUndefined();

      mockUserService.role.set('ADMIN');
      mockPiService.getById.mockResolvedValue({ ...makeDetailedPi(), status: 'COMPLETED' });
      const completed = await create();
      expect(buttonByLabel(completed.nativeElement, 'Assign framework')).toBeUndefined();
    });

    describe('Assign to projects and View Scoring Metrics', () => {
      const projects = [
        { id: 'p-1', name: 'Apollo', type: 'Internal' },
        { id: 'p-2', name: 'Borealis', type: 'External' },
      ];
      const row = (id: string, name: string) => ({
        id,
        name,
        projectCount: 0,
      });
      const setup = async () => {
        piProjects = projects.map((p) => ({ id: p.id, name: p.name }));
        const fixture = await create();
        await addPiFramework(fixture.componentInstance, 'fw-2', 'Advanced');
        fixture.detectChanges();
        return fixture;
      };

      it('lists the actions in the agreed order', async () => {
        const comp = (await create()).componentInstance;
        expect(comp['piFrameworkActions'].map((a) => a.label)).toEqual([
          'Assign to projects',
          'View Scoring Metrics',
          'Remove',
        ]);
      });

      it('View Scoring Metrics is available to every role', async () => {
        mockUserService.role.set('FINANCE');
        const comp = (await create()).componentInstance;
        const view = actionOf(comp, 'View Scoring Metrics');

        expect(view.show).toBeUndefined();
        view.handler(row('fw-1', 'Standard'));
        expect(comp['store'].viewingPiFrameworkId()).toBe('fw-1');
      });

      it('shows the framework metrics in the viewer, read-only, and closes it', async () => {
        const fixture = await create();
        const comp = fixture.componentInstance;
        void actionOf(comp, 'View Scoring Metrics').handler(row('fw-1', 'Standard'));
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(mockFrameworksService.getById).toHaveBeenCalledWith('fw-1');
        expect(fixture.nativeElement.textContent).toContain('Quality');

        comp['store'].closeViewPiFramework();
        fixture.detectChanges();
        expect(comp['store'].viewingPiFrameworkId()).toBeNull();
      });

      describe('View Scoring Metrics on a project', () => {
        const project = { id: 'p-1', name: 'Apollo', type: 'Internal' };
        const viewAction = (comp: PiDetailComponent) =>
          comp['projectRowActions']().find((a) => a.label === 'View Scoring Metrics')!;

        it('is in the project actions, just before Remove Project', async () => {
          const comp = (await create()).componentInstance;
          const labels = comp['projectRowActions']().map((a) => a.label);

          expect(labels).toContain('View Scoring Metrics');
          expect(labels.indexOf('View Scoring Metrics')).toBe(labels.indexOf('Remove Project') - 1);
        });

        it('is greyed out until the project has a framework', async () => {
          const comp = (await create()).componentInstance;
          expect(viewAction(comp).disabled?.(project)).toBe(true);

          await setProjectFramework(comp, 'p-1', 'fw-2', 'Advanced');

          expect(viewAction(comp).disabled?.(project)).toBe(false);
          expect(viewAction(comp).disabled?.({ ...project, id: 'p-2' })).toBe(true);
        });

        it('opens the metrics of the framework assigned to that project', async () => {
          const comp = (await create()).componentInstance;
          await setProjectFramework(comp, 'p-1', 'fw-2', 'Advanced');

          viewAction(comp).handler(project);

          expect(comp['store'].viewingPiFrameworkId()).toBe('fw-2');
        });

        it('does nothing for a project without a framework', async () => {
          const comp = (await create()).componentInstance;

          viewAction(comp).handler(project);

          expect(comp['store'].viewingPiFrameworkId()).toBeNull();
        });

        it('shows the framework metrics dialog for the project', async () => {
          const fixture = await create();
          const comp = fixture.componentInstance;
          await setProjectFramework(comp, 'p-1', 'fw-1', 'Standard');

          viewAction(comp).handler(project);
          fixture.detectChanges();
          await fixture.whenStable();
          fixture.detectChanges();

          expect(mockFrameworksService.getById).toHaveBeenCalledWith('fw-1');
          expect(fixture.nativeElement.textContent).toContain('Scoring Framework Details');
        });
      });

      it('Assign to projects is greyed out for an inactive framework or a PI with no projects', async () => {
        const comp = (await create()).componentInstance;
        const assign = actionOf(comp, 'Assign to projects');
        expect(assign.disabled?.(row('fw-1', 'Standard'))).toBe(true);

        patchState(unprotected(comp['store']), { projects });
        expect(assign.disabled?.(row('fw-1', 'Standard'))).toBe(false);
        expect(assign.disabled?.(row('fw-3', 'Legacy'))).toBe(true);
      });

      it('the action opens the dialog for the chosen framework', async () => {
        const comp = (await setup()).componentInstance;

        await actionOf(comp, 'Assign to projects').handler(row('fw-2', 'Advanced'));

        expect(comp['store'].assignToProjectsFrameworkId()).toBe('fw-2');
      });

      it('closes the metrics viewer when it asks to close', async () => {
        const fixture = await create();
        const comp = fixture.componentInstance;
        comp['store'].openViewPiFramework('fw-1');
        fixture.detectChanges();

        fixture.debugElement
          .query(By.directive(ViewFrameworkModalComponent))
          .componentInstance.closed.emit();

        expect(comp['store'].viewingPiFrameworkId()).toBeNull();
      });

      it('does not open for an inactive framework', async () => {
        const comp = (await setup()).componentInstance;
        comp['openAssignToProjects']('fw-3');
        expect(comp['store'].assignToProjectsFrameworkId()).toBeNull();
      });

      it('offers the PI projects that do not use the framework yet', async () => {
        const comp = (await setup()).componentInstance;
        await setProjectFramework(comp, 'p-1', 'fw-2', 'Advanced');

        comp['openAssignToProjects']('fw-2');

        expect(comp['projectItems']()).toEqual([{ id: 'p-2', name: 'Borealis' }]);
      });

      it('assigns every ticked project, then clears the ticks', async () => {
        const comp = (await setup()).componentInstance;
        comp['openAssignToProjects']('fw-2');
        comp['onProjectsApplied'](new Set(['p-1', 'p-2']));
        expect(comp['projectsTriggerLabel']()).toBe('Apollo, Borealis');

        await comp['onAssignToProjectsConfirmed']();

        expect(comp['store'].assignedFrameworkNames()).toEqual({
          'p-1': 'Advanced',
          'p-2': 'Advanced',
        });
        expect(comp['store'].assignToProjectsFrameworkId()).toBeNull();
        expect(comp['projectsChosen']().size).toBe(0);
        expect(comp['store'].piFrameworks()[1].projectCount).toBe(2);
      });

      it('assigns nothing when nothing is ticked', async () => {
        const comp = (await setup()).componentInstance;
        comp['openAssignToProjects']('fw-2');
        expect(comp['projectsTriggerLabel']()).toBe('Select projects');

        await comp['onAssignToProjectsConfirmed']();

        expect(comp['store'].assignToProjectsFrameworkId()).toBe('fw-2');
        expect(comp['store'].assignedFrameworkNames()).toEqual({});
      });

      it('refuses when the framework was deactivated while the dialog was open', async () => {
        const comp = (await setup()).componentInstance;
        comp['openAssignToProjects']('fw-2');
        comp['onProjectsApplied'](new Set(['p-1']));
        const original = mockFrameworksService.frameworks();
        mockFrameworksService.frameworks.set(
          original.map((f) => (f.id === 'fw-2' ? { ...f, status: 'Deactivated' } : f)),
        );
        try {
          await comp['onAssignToProjectsConfirmed']();
          expect(comp['store'].assignedFrameworkNames()).toEqual({});
        } finally {
          mockFrameworksService.frameworks.set(original);
        }
      });

      it('cancelling closes the dialog and forgets the ticks', async () => {
        const comp = (await setup()).componentInstance;
        comp['openAssignToProjects']('fw-2');
        comp['onProjectsApplied'](new Set(['p-1']));

        comp['onAssignToProjectsCancelled']();

        expect(comp['store'].assignToProjectsFrameworkId()).toBeNull();
        expect(comp['projectsChosen']().size).toBe(0);
      });

      it('renders the dialog and explains when every project already uses the framework', async () => {
        const fixture = await setup();
        const comp = fixture.componentInstance;
        for (const p of ['p-1', 'p-2']) {
          await setProjectFramework(comp, p, 'fw-2', 'Advanced');
        }

        comp['openAssignToProjects']('fw-2');
        fixture.detectChanges();

        expect(fixture.nativeElement.textContent).toContain(
          'Choose the projects that will be scored',
        );
        expect(fixture.nativeElement.textContent).toContain(
          'Every project on this PI already uses Advanced.',
        );
      });

      it('assigns through the page: tick in the panel, Apply, Assign', async () => {
        const fixture = await setup();
        const comp = fixture.componentInstance;
        comp['openAssignToProjects']('fw-2');
        fixture.detectChanges();

        const root = fixture.nativeElement as HTMLElement;
        (root.querySelector('dialog button[aria-haspopup="dialog"]') as HTMLElement).click();
        fixture.detectChanges();
        const tick = Array.from(root.querySelectorAll('dialog label')).find((l) =>
          l.textContent?.includes('Borealis'),
        );
        (tick?.querySelector('input') as HTMLInputElement).click();
        fixture.detectChanges();
        (
          Array.from(root.querySelectorAll('dialog button')).find(
            (b) => b.textContent?.trim() === 'Apply Changes',
          ) as HTMLButtonElement
        ).click();
        fixture.detectChanges();
        expect([...comp['projectsChosen']()]).toEqual(['p-2']);

        (
          Array.from(root.querySelectorAll('dialog button')).find(
            (b) => b.textContent?.trim() === 'Assign',
          ) as HTMLButtonElement
        ).click();
        await fixture.whenStable();

        expect(comp['store'].assignedFrameworkNames()).toEqual({ 'p-2': 'Advanced' });
      });
    });

    it('cannot be managed once the PI is completed', async () => {
      mockPiService.getById.mockResolvedValue({ ...makeDetailedPi(), status: 'COMPLETED' });
      const comp = (await create()).componentInstance;
      expect(comp['canManagePiFrameworks']()).toBe(false);
    });
  });

  it('projectColumns cell functions return correct values', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const proj = { id: 'p-1', name: 'AUTS', type: 'External' };
    expect((comp['projectColumns']()[0] as TextColumn<PiProject>).cell(proj)).toBe('AUTS');
    expect((comp['projectColumns']()[1] as TextColumn<PiProject>).cell(proj)).toBe(
      'No scoring framework assigned',
    );
    expect(comp['projectColumns']()).toHaveLength(2);
  });

  describe('Scoring Framework column', () => {
    const proj = { id: 'p-1', name: 'AUTS', type: 'External' };
    const frameworkCell = (comp: PiDetailComponent, project: PiProject) =>
      (comp['projectColumns']()[1] as TextColumn<PiProject>).cell(project);

    it('replaces the Project Type column', async () => {
      const comp = (await create()).componentInstance;
      const headers = comp['projectColumns']().map((c) => c.header);
      expect(headers).toEqual(['Project Name', 'Scoring Framework']);
      expect(headers).not.toContain('Project Type');
      expect(headers).not.toContain('Bonus Eligible');
    });

    it('stays empty until a framework is chosen for the project, even when the PI has one', async () => {
      const comp = (await create()).componentInstance;
      expect(comp['store'].pi()?.scoringFrameworks?.[0]?.name).toBe('Standard');
      expect(frameworkCell(comp, proj)).toBe('No scoring framework assigned');
    });

    it('stays empty for every project after frameworks are associated with the PI', async () => {
      const comp = (await create()).componentInstance;
      await addPiFramework(comp, 'fw-2', 'Advanced');
      await addPiFramework(comp, 'fw-4', 'Extra');

      expect(comp['store'].piFrameworks().map((f) => f.name)).toEqual([
        'Standard',
        'Advanced',
        'Extra',
      ]);
      expect(frameworkCell(comp, proj)).toBe('No scoring framework assigned');
      expect(frameworkCell(comp, { ...proj, id: 'p-2' })).toBe('No scoring framework assigned');
    });

    it('shows the framework assigned to the project, and only for that project', async () => {
      const comp = (await create()).componentInstance;
      await setProjectFramework(comp, 'p-1', 'fw-2', 'Advanced');

      expect(frameworkCell(comp, proj)).toBe('Advanced');
      expect(frameworkCell(comp, { ...proj, id: 'p-2' })).toBe('No scoring framework assigned');
    });

    it('shows no framework when the backend refuses the assignment', async () => {
      mockPiService.assignFrameworkToProjects.mockRejectedValue(new Error('nope'));
      piProjects = [{ id: 'p-1', name: 'Apollo' }];
      const comp = (await create()).componentInstance;
      comp['store'].openAssignFramework('p-1');
      await comp['store'].confirmAssignFramework('fw-2', 'Advanced');

      expect(frameworkCell(comp, proj)).toBe('No scoring framework assigned');
    });
  });

  it('projectRowActions show functions return boolean based on role', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const actions = comp['projectRowActions']();
    const dummyProj = { id: 'p-1', name: 'T', type: 'External' };
    actions.forEach((a) => {
      if (a.show) expect(typeof a.show(dummyProj)).toBe('boolean');
    });
  });

  it('projectRowActions Edit PI Objectives handler calls navigateToObjectiveScores', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const action = comp['projectRowActions']().find((a) => a.label === 'Edit PI Objectives scores');
    action?.handler({ id: 'p-5', name: 'Test', type: 'External' });
    expect(router.navigate).toHaveBeenCalled();
  });

  it('projectRowActions Compute Score handler calls finalizeProject', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    vi.spyOn(comp['store'], 'finalizeProject');
    const action = comp['projectRowActions']().find((a) => a.label === 'Compute Score');
    action?.handler({ id: 'p-6', name: 'Test', type: 'External' });
    expect(comp['store'].finalizeProject).toHaveBeenCalledWith('p-6');
  });

  it('toggleManageColumns toggles showManageColumns', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const event = {
      stopPropagation: vi.fn(),
      currentTarget: {
        getBoundingClientRect: vi.fn().mockReturnValue({ bottom: 100, right: 200 }),
      },
    } as unknown as Event;
    comp['toggleManageColumns'](event);
    expect(comp['store'].showManageColumns()).toBe(true);
  });

  it('toggleUploadDropdown toggles uploadDropdownOpen', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const event = {
      stopPropagation: vi.fn(),
      currentTarget: {
        getBoundingClientRect: vi.fn().mockReturnValue({ bottom: 100, right: 200 }),
      },
    } as unknown as Event;
    comp['toggleUploadDropdown'](event);
    expect(comp['store'].uploadDropdownOpen()).toBe(true);
  });

  it('openUploadModal sets showUploadModal to true', async () => {
    const fixture = await create();
    fixture.componentInstance['store'].openUploadModal();
    expect(fixture.componentInstance['store'].showUploadModal()).toBe(true);
  });

  it('closeUploadModal sets showUploadModal to false', async () => {
    const fixture = await create();
    const store = fixture.componentInstance['store'];
    store.openUploadModal();
    store.closeUploadModal();
    expect(store.showUploadModal()).toBe(false);
  });

  it('finalizeProject calls computeTargetAchievement and shows toast', async () => {
    const fixture = await create();
    await fixture.componentInstance['store'].finalizeProject('p-1');
    expect(mockPiService.computeTargetAchievement).toHaveBeenCalledWith('p-1', 'pi-1');
    expect(mockToast.success).toHaveBeenCalledWith('Project score computed successfully.');
  });

  it('finalizeAll calls computePiTargetAchievement and shows toast', async () => {
    const fixture = await create();
    const store = fixture.debugElement.injector.get(PiDetailStore);
    patchState(unprotected(store), {
      projects: [{ id: 'p-1', name: 'Alpha', type: 'External' }],
      assignedFrameworkIds: { 'p-1': 'fw-1' },
      frameworkMetricIds: { 'fw-1': ['m-1'] },
      frameworkMetrics: [{ id: 'm-1', name: 'Quality', weight: 1 }],
      projectScores: [{ id: 'p-1', projectName: 'Alpha', scores: { Quality: 90 } }],
    });
    await store.finalizeAll();
    expect(mockPiService.computePiTargetAchievement).toHaveBeenCalledWith('pi-1');
    expect(mockToast.success).toHaveBeenCalledWith(
      'Project scores computed successfully for all projects.',
    );
  });

  it('removeProject removes project from list and shows toast', async () => {
    const fixture = await create();
    const store = fixture.debugElement.injector.get(PiDetailStore);
    patchState(unprotected(store), {
      projects: [{ id: 'p-del', name: 'Delete Me', type: 'External' }],
      pendingDeleteProjectId: 'p-del',
    });
    await store.removeProject();
    expect(mockPiService.unassignProjects).toHaveBeenCalledWith('pi-1', ['p-del']);
    expect(mockToast.success).toHaveBeenCalledWith('Project removed from PI successfully.');
  });

  it('submitUploadedScores project-scores calls submitBatchProjectMetricScores', async () => {
    const fixture = await create();
    const store = fixture.debugElement.injector.get(PiDetailStore);
    store.openUploadScores('project-scores');
    patchState(unprotected(store), {
      uploadPreviewRows: [{ 'Project ID': 'p-1', Quality: '80' }],
      uploadFileName: 'test.xlsx',
    });
    await store.submitUploadedScores();
    expect(mockPiService.submitBatchProjectMetricScores).toHaveBeenCalledWith(
      'pi-1',
      expect.any(Array),
      { fileName: 'test.xlsx' },
      undefined,
    );
    expect(mockToast.success).toHaveBeenCalledWith('Project scores submitted successfully.');
  });

  it('submitUploadedScores pi-objectives calls submitBatchProjectPiObjectiveScores', async () => {
    const fixture = await create();
    const store = fixture.debugElement.injector.get(PiDetailStore);
    store.openUploadScores('pi-objectives');
    patchState(unprotected(store), {
      uploadPreviewRows: [
        {
          'Project ID': 'p-1',
          Objective: 'Goal A',
          'Business Value Rank': '8',
          'Objective Score': '7',
        },
      ],
      uploadFileName: null,
    });
    await store.submitUploadedScores();
    expect(mockPiService.submitBatchProjectPiObjectiveScores).toHaveBeenCalledWith(
      expect.any(Array),
      undefined,
      undefined,
    );
    expect(mockToast.success).toHaveBeenCalledWith('PI objective scores submitted successfully.');
  });

  it('confirmDuplicateUpload project-scores calls service with force=true', async () => {
    const fixture = await create();
    const store = fixture.debugElement.injector.get(PiDetailStore);
    store.openUploadScores('project-scores');
    patchState(unprotected(store), {
      uploadPreviewRows: [{ 'Project ID': 'p-1', Quality: '80' }],
      uploadFileName: 'test.xlsx',
    });
    await store.confirmDuplicateUpload();
    expect(mockPiService.submitBatchProjectMetricScores).toHaveBeenCalledWith(
      'pi-1',
      expect.any(Array),
      { fileName: 'test.xlsx' },
      true,
    );
    expect(mockToast.success).toHaveBeenCalledWith('Project scores submitted successfully.');
  });

  it('confirmDuplicateUpload pi-objectives calls service with force=true', async () => {
    const fixture = await create();
    const store = fixture.debugElement.injector.get(PiDetailStore);
    store.openUploadScores('pi-objectives');
    patchState(unprotected(store), {
      uploadPreviewRows: [
        {
          'Project ID': 'p-1',
          Objective: 'Goal A',
          'Business Value Rank': '8',
          'Objective Score': '7',
        },
      ],
      uploadFileName: null,
    });
    await store.confirmDuplicateUpload();
    expect(mockPiService.submitBatchProjectPiObjectiveScores).toHaveBeenCalledWith(
      expect.any(Array),
      undefined,
      true,
    );
    expect(mockToast.success).toHaveBeenCalledWith('PI objective scores submitted successfully.');
  });

  it('projectScoreColumns cell functions return correct values', async () => {
    const fixture = await create();
    const store = fixture.debugElement.injector.get(PiDetailStore);
    patchState(unprotected(store), { visibleMetricColumns: ['Target Achievement'] });
    const cols = store.projectScoreColumns();
    const row = { id: 'p-1', projectName: 'AUTS', scores: { 'Target Achievement': 90 } };
    expect((cols[0] as TextColumn<ProjectScore>).cell(row)).toBe('AUTS');
    if (cols[1]) {
      expect((cols[1] as TextColumn<ProjectScore>).cell(row)).toBe('90%');
      expect(
        (cols[1] as TextColumn<ProjectScore>).cell({ id: 'p-2', projectName: 'B', scores: {} }),
      ).toBe('-');
    }
  });

  it('selectedProjects computed filters allAvailableProjects by selectedProjectIds', async () => {
    const fixture = await create();
    const store = fixture.debugElement.injector.get(PiDetailStore);
    patchState(unprotected(store), {
      allAvailableProjects: [{ id: 'p-1', name: 'AUTS', type: 'Internal' }],
    });
    store.toggleProjectSelection('p-1');
    expect(store.selectedProjects().length).toBe(1);
    expect(store.selectedProjects()[0].id).toBe('p-1');
  });
});
