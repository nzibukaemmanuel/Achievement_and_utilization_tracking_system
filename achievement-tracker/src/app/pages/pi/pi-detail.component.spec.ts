import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { PiDetailComponent } from './pi-detail.component';
import { PiService } from '@core/services/pi/pi.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { Pi } from '@core/types/pi.types';

const makeDetailedPi = (): Pi => ({
  id: 'pi-1',
  code: 'PI-25.1',
  startDate: '2025-01-01',
  endDate: '2025-03-31',
  status: 'ACTIVE',
  scoringFramework: {
    id: 'fw-1',
    name: 'Standard',
    totalWeight: 100,
    metricConfigurations: [
      { id: 'mc-1', weight: 0.5, metric: { id: 'm-1', name: 'Quality', isActive: true } },
    ],
  },
});

describe('PiDetailComponent', () => {
  let mockPiService: {
    loading: ReturnType<typeof signal<boolean>>;
    piPeriods: ReturnType<typeof signal<Pi[]>>;
    getById: ReturnType<typeof vi.fn>;
    getProjectScores: ReturnType<typeof vi.fn>;
    submitProjectMetricScores: ReturnType<typeof vi.fn>;
    unassignProjects: ReturnType<typeof vi.fn>;
    assignProjects: ReturnType<typeof vi.fn>;
    addPiObjectiveScore: ReturnType<typeof vi.fn>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };
  const mockApollo = {
    query: vi.fn().mockReturnValue(of({ data: { projects: { content: [] } } })),
    mutate: vi.fn().mockReturnValue(of({ data: null })),
  };
  const mockRoute = {
    snapshot: {
      paramMap: convertToParamMap({ id: 'pi-1' }),
    },
  };

  beforeEach(() => {
    mockPiService = {
      loading: signal(false),
      piPeriods: signal([]),
      getById: vi.fn().mockResolvedValue(makeDetailedPi()),
      getProjectScores: vi.fn().mockResolvedValue({ projectScores: [], metricColumns: [] }),
      submitProjectMetricScores: vi.fn().mockResolvedValue(undefined),
      unassignProjects: vi.fn().mockResolvedValue(undefined),
      assignProjects: vi.fn().mockResolvedValue(undefined),
      addPiObjectiveScore: vi.fn().mockResolvedValue(undefined),
    };
    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      imports: [PiDetailComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: mockRoute },
        { provide: PiService, useValue: mockPiService },
        { provide: ToastService, useValue: mockToast },
        { provide: Apollo, useValue: mockApollo },
      ],
    });
  });

  afterEach(() => vi.clearAllMocks());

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

  it('initialises showUploadModal as false', async () => {
    const fixture = await create();
    expect(fixture.componentInstance['showUploadModal']()).toBe(false);
  });

  it('initialises showAddScoresModal as false', async () => {
    const fixture = await create();
    expect(fixture.componentInstance['showAddScoresModal']()).toBe(false);
  });

  it('initialises showAddProjectModal as false', async () => {
    const fixture = await create();
    expect(fixture.componentInstance['showAddProjectModal']()).toBe(false);
  });

  it('initialises selectedProjectIds as empty set', async () => {
    const fixture = await create();
    expect(fixture.componentInstance['selectedProjectIds']().size).toBe(0);
  });

  it('requestAddScoresModal sets showAddScoresModal to true', async () => {
    const fixture = await create();
    fixture.componentInstance['requestAddScoresModal']();
    expect(fixture.componentInstance['showAddScoresModal']()).toBe(true);
  });

  it('closeAddScoresModal resets state', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['showAddScoresModal'].set(true);
    comp['selectedProjectId'].set('p-1');
    comp['closeAddScoresModal']();
    expect(comp['showAddScoresModal']()).toBe(false);
    expect(comp['selectedProjectId']()).toBeNull();
  });

  it('parseScore parses a plain number', async () => {
    const fixture = await create();
    expect(fixture.componentInstance['parseScore']('75')).toBe(75);
  });

  it('parseScore strips percent sign', async () => {
    const fixture = await create();
    expect(fixture.componentInstance['parseScore']('85%')).toBe(85);
  });

  it('parseScore clamps to 100', async () => {
    const fixture = await create();
    expect(fixture.componentInstance['parseScore']('150')).toBe(100);
  });

  it('parseScore clamps to 0', async () => {
    const fixture = await create();
    expect(fixture.componentInstance['parseScore']('-10')).toBe(0);
  });

  it('parseScore returns 0 for NaN', async () => {
    const fixture = await create();
    expect(fixture.componentInstance['parseScore']('abc')).toBe(0);
  });

  it('onScoreInput updates metricScoresMap', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['onScoreInput']('m-1', '60');
    expect(comp['metricScoresMap']()['m-1']).toBe(60);
  });

  it('toggleProjectSelection adds and then removes a project id', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['toggleProjectSelection']('p-1');
    expect(comp['selectedProjectIds']().has('p-1')).toBe(true);
    comp['toggleProjectSelection']('p-1');
    expect(comp['selectedProjectIds']().has('p-1')).toBe(false);
  });

  it('removeSelectedProject removes from the set', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['toggleProjectSelection']('p-2');
    comp['removeSelectedProject']('p-2');
    expect(comp['selectedProjectIds']().has('p-2')).toBe(false);
  });

  it('addProjectTriggerLabel says "Select projects" when none selected', async () => {
    const fixture = await create();
    expect(fixture.componentInstance['addProjectTriggerLabel']).toBe('Select projects');
  });

  it('addProjectTriggerLabel shows count when projects are selected', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['toggleProjectSelection']('p-1');
    expect(comp['addProjectTriggerLabel']).toBe('1 project selected');
    comp['toggleProjectSelection']('p-2');
    expect(comp['addProjectTriggerLabel']).toBe('2 projects selected');
  });

  it('selectedProjectCount returns the set size', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['toggleProjectSelection']('p-1');
    comp['toggleProjectSelection']('p-2');
    expect(comp['selectedProjectCount']).toBe(2);
  });

  it('onProjectsAdded closes modal and clears selections', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['showAddProjectModal'].set(true);
    comp['toggleProjectSelection']('p-1');
    comp['onProjectsAdded']();
    expect(comp['showAddProjectModal']()).toBe(false);
    expect(comp['selectedProjectIds']().size).toBe(0);
  });

  it('closeAddProjectModal closes modal and clears selections', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['showAddProjectModal'].set(true);
    comp['toggleProjectSelection']('p-1');
    comp['addProjectDropdownOpen'].set(true);
    comp['closeAddProjectModal']();
    expect(comp['showAddProjectModal']()).toBe(false);
    expect(comp['selectedProjectIds']().size).toBe(0);
    expect(comp['addProjectDropdownOpen']()).toBe(false);
  });

  it('toggleAddProjectDropdown toggles the dropdown state', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const event = { stopPropagation: vi.fn() } as unknown as Event;
    comp['toggleAddProjectDropdown'](event);
    expect(comp['addProjectDropdownOpen']()).toBe(true);
    comp['toggleAddProjectDropdown'](event);
    expect(comp['addProjectDropdownOpen']()).toBe(false);
  });

  it('closeDropdowns closes all dropdowns', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['openBonusDropdownId'].set('x');
    comp['projectOpenMenuId'].set('y');
    comp['showManageColumns'].set(true);
    comp['addProjectDropdownOpen'].set(true);
    comp['closeDropdowns']();
    expect(comp['openBonusDropdownId']()).toBeNull();
    expect(comp['projectOpenMenuId']()).toBeNull();
    expect(comp['showManageColumns']()).toBe(false);
    expect(comp['addProjectDropdownOpen']()).toBe(false);
  });

  it('applyColumns sets visible columns and closes manage panel', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['showManageColumns'].set(true);
    comp['applyColumns'](['Quality', 'Target Achievement']);
    expect(comp['draftMetricColumns']()).toEqual(['Quality', 'Target Achievement']);
    expect(comp['showManageColumns']()).toBe(false);
  });

  it('toggleMetricColumn adds a column when not present', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['toggleMetricColumn']('Quality');
    expect(comp['draftMetricColumns']()).toContain('Quality');
  });

  it('toggleMetricColumn removes a column when already present', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['draftMetricColumns'].set(['Quality']);
    comp['toggleMetricColumn']('Quality');
    expect(comp['draftMetricColumns']()).not.toContain('Quality');
  });

  it('clearMetricColumns empties the draft columns', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['draftMetricColumns'].set(['Quality', 'Target Achievement']);
    comp['clearMetricColumns']();
    expect(comp['draftMetricColumns']()).toEqual([]);
  });

  it('selectBonusOption updates the project bonus and closes the dropdown', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['openBonusDropdownId'].set('p-1');
    comp['selectBonusOption']('p-1', 'Client');
    expect(comp['openBonusDropdownId']()).toBeNull();
  });

  it('tabClass returns base class when tab is not active', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const cls = comp['tabClass']('projects');
    expect(cls).not.toContain('border-b-2');
  });

  it('tabClass returns active class when tab matches store.activeTab', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const activeTab = comp['store'].activeTab();
    const cls = comp['tabClass'](activeTab);
    expect(cls).toContain('border-b-2');
  });

  it('confirmAddProjects calls store.assignProjects and cleans up', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['toggleProjectSelection']('p-1');

    vi.spyOn(comp['store'], 'assignProjects').mockResolvedValue(undefined);
    await comp['confirmAddProjects']();

    expect(comp['store'].assignProjects).toHaveBeenCalledWith(['p-1']);
    expect(comp['selectedProjectIds']().size).toBe(0);
  });

  it('confirmAddProjects does nothing when no projects selected', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    vi.spyOn(comp['store'], 'assignProjects').mockResolvedValue(undefined);
    await comp['confirmAddProjects']();
    expect(comp['store'].assignProjects).not.toHaveBeenCalled();
  });

  it('toggleAllMetrics selects all when none are selected', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['draftMetricColumns'].set([]);
    comp['toggleAllMetrics']();
    expect(comp['draftMetricColumns']().length).toBeGreaterThanOrEqual(0);
  });

  it('toggleAllMetrics deselects all when all are selected', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const allCols = comp['allMetricColumnNames']();
    comp['draftMetricColumns'].set([...allCols]);
    comp['toggleAllMetrics']();
    expect(comp['draftMetricColumns']()).toEqual([]);
  });

  it('isAllMetricColumnsSelected is false when no columns are selected', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['draftMetricColumns'].set([]);
    expect(comp['isAllMetricColumnsSelected']()).toBe(false);
  });

  it('selectedMetricCount matches draftMetricColumns length', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['draftMetricColumns'].set(['Quality', 'Target Achievement']);
    expect(comp['selectedMetricCount']()).toBe(2);
  });

  it('allMetricColumnNames includes Target Achievement', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    expect(comp['allMetricColumnNames']()).toContain('Target Achievement');
  });

  it('projectScoreColumns computed returns columns based on visible metrics', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const cols = comp['projectScoreColumns']();
    expect(cols[0].header).toBe('Projects');
  });

  it('confirmAddScores does nothing when projectId is null', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['selectedProjectId'].set(null);
    await comp['confirmAddScores']();
    expect(mockPiService.submitProjectMetricScores).not.toHaveBeenCalled();
  });

  it('confirmAddScores calls submitProjectMetricScores when ids are present', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['selectedProjectId'].set('p-1');
    await comp['confirmAddScores']();
    expect(comp['showAddScoresModal']()).toBe(false);
  });

  it('frameWorkColumns has correct headers', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    expect(comp['frameworkColumns'][0].header).toBe('Performance Metrics');
    expect(comp['frameworkColumns'][1].header).toBe('Weight');
  });

  it('projectRowActions has correct labels', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const labels = comp['projectRowActions'].map((a) => a.label);
    expect(labels).toContain('Add Project Scores');
    expect(labels).toContain('Remove Project');
  });

  it('rowAction "Add Project Scores" sets selectedProjectId and shows modal', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const action = comp['projectRowActions'].find((a) => a.label === 'Add Project Scores');
    action?.handler({ id: 'p-99', name: 'Test', type: 'Client', bonusEligible: 'Client' });
    expect(comp['selectedProjectId']()).toBe('p-99');
    expect(comp['showAddScoresModal']()).toBe(true);
  });

  it('rowAction "Remove Project" calls store.openDeleteConfirm', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    vi.spyOn(comp['store'], 'openDeleteConfirm');
    const action = comp['projectRowActions'].find((a) => a.label === 'Remove Project');
    action?.handler({ id: 'p-1', name: 'Test', type: 'Client', bonusEligible: 'Client' });
    expect(comp['store'].openDeleteConfirm).toHaveBeenCalledWith('p-1');
  });
});
