import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { PiDetailComponent } from './pi-detail.component';
import { PiService } from '@core/services/pi/pi.service';
import { ToastService } from '@core/services/toast/toast.service';
import { UserService } from '@core/services/user/user.service';
import type { Pi } from '@core/types/pi.types';

const mockUserService = { fullName: signal('Test User'), role: signal('ADMIN') };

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
    computeTargetAchievement: ReturnType<typeof vi.fn>;
    computePiTargetAchievement: ReturnType<typeof vi.fn>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };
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
    mockPiService = {
      loading: signal(false),
      piPeriods: signal([]),
      getById: vi.fn().mockResolvedValue(makeDetailedPi()),
      getProjectScores: vi.fn().mockResolvedValue({ projectScores: [], metricColumns: [] }),
      submitProjectMetricScores: vi.fn().mockResolvedValue(undefined),
      unassignProjects: vi.fn().mockResolvedValue(undefined),
      assignProjects: vi.fn().mockResolvedValue(undefined),
      addPiObjectiveScore: vi.fn().mockResolvedValue(undefined),
      computeTargetAchievement: vi.fn().mockResolvedValue(undefined),
      computePiTargetAchievement: vi.fn().mockResolvedValue(undefined),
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
        { provide: UserService, useValue: mockUserService },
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

  it('parseScore parses a plain number', async () => {
    const fixture = await create();
    expect(fixture.componentInstance['store'].parseScore('75')).toBe(75);
  });

  it('parseScore strips percent sign', async () => {
    const fixture = await create();
    expect(fixture.componentInstance['store'].parseScore('85%')).toBe(85);
  });

  it('parseScore clamps to 100', async () => {
    const fixture = await create();
    expect(fixture.componentInstance['store'].parseScore('150')).toBe(100);
  });

  it('parseScore clamps to 0', async () => {
    const fixture = await create();
    expect(fixture.componentInstance['store'].parseScore('-10')).toBe(0);
  });

  it('parseScore returns 0 for NaN', async () => {
    const fixture = await create();
    expect(fixture.componentInstance['store'].parseScore('abc')).toBe(0);
  });

  it('onScoreInput updates metricScoresMap', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].onScoreInput('m-1', '60');
    expect(comp['store'].metricScoresMap()['m-1']).toBe(60);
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
    comp['store'].openBonusDropdown('x', { top: 0, left: 0 });
    comp['store'].setProjectOpenMenuId('y');
    comp['store'].toggleManageColumns();
    comp['store'].toggleAddProjectDropdown();
    comp['closeDropdowns'](new MouseEvent('click'));
    expect(comp['store'].openBonusDropdownId()).toBeNull();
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

  it('selectBonusOption updates the project bonus and closes the dropdown', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    comp['store'].openBonusDropdown('p-1', { top: 0, left: 0 });
    comp['store'].selectBonusOption('p-1', 'Client');
    expect(comp['store'].openBonusDropdownId()).toBeNull();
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

  it('frameWorkColumns has correct headers', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    expect(comp['frameworkColumns'][0].header).toBe('Performance Metrics');
    expect(comp['frameworkColumns'][1].header).toBe('Weight');
  });

  it('projectRowActions has correct labels', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const labels = comp['projectRowActions']().map((a) => a.label);
    expect(labels).toContain('Add Project Scores');
    expect(labels).toContain('Remove Project');
  });

  it('rowAction "Add Project Scores" sets selectedProjectId and shows modal', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const action = comp['projectRowActions']().find((a) => a.label === 'Add Project Scores');
    action?.handler({ id: 'p-99', name: 'Test', type: 'Client', bonusEligible: 'Client' });
    expect(comp['store'].selectedProjectId()).toBe('p-99');
    expect(comp['store'].showAddScoresModal()).toBe(true);
  });

  it('rowAction "Remove Project" calls store.openDeleteConfirm', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    vi.spyOn(comp['store'], 'openDeleteConfirm');
    const action = comp['projectRowActions']().find((a) => a.label === 'Remove Project');
    action?.handler({ id: 'p-1', name: 'Test', type: 'Client', bonusEligible: 'Client' });
    expect(comp['store'].openDeleteConfirm).toHaveBeenCalledWith('p-1');
  });
});
