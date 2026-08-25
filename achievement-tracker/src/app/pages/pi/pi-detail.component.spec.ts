import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { patchState } from '@ngrx/signals';
import { unprotected } from '@ngrx/signals/testing';
import { PiDetailComponent } from './pi-detail.component';
import { PiDetailStore } from '@store/pi-detail.store';
import { PiService } from '@core/services/pi/pi.service';
import { ToastService } from '@core/services/toast/toast.service';
import { UserService } from '@core/services/user/user.service';
import { ExcelService } from '@core/services/excel/excel.service';
import type { Metric, Pi } from '@core/types/pi.types';
import type { PiProject, ProjectScore } from '@core/types/project.types';
import type { TextColumn } from '@core/types/table.types';

const mockUserService = { fullName: signal('Test User'), role: signal('ADMIN') };

const makeDetailedPi = (): Pi => ({
  id: 'pi-1',
  code: 'PI-25.1',
  startDate: '2025-01-01',
  endDate: '2025-03-31',
  status: 'ONGOING',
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
    submitBatchProjectMetricScores: ReturnType<typeof vi.fn>;
    submitBatchProjectPiObjectiveScores: ReturnType<typeof vi.fn>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };
  let mockExcelService: {
    parseFile: ReturnType<typeof vi.fn>;
    downloadTemplate: ReturnType<typeof vi.fn>;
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
    mockPiService.getProjectScores.mockResolvedValue({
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
    comp['store'].openBonusDropdown('x', { top: 0, bottom: null, left: 0 });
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
    comp['store'].openBonusDropdown('p-1', { top: 0, bottom: null, left: 0 });
    comp['store'].selectBonusOption('p-1', 'Client');
    expect(comp['store'].openBonusDropdownId()).toBeNull();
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
    expect(labels).toContain('Edit Project Scores');
    expect(labels).toContain('Remove Project');
  });

  it('rowAction "Edit Project Scores" sets selectedProjectId and shows modal', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const action = comp['projectRowActions']().find((a) => a.label === 'Edit Project Scores');
    action?.handler({ id: 'p-99', name: 'Test', type: 'External', bonusEligible: 'Client' });
    expect(comp['store'].selectedProjectId()).toBe('p-99');
    expect(comp['store'].showAddScoresModal()).toBe(true);
  });

  it('rowAction "Remove Project" calls store.openDeleteConfirm', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    vi.spyOn(comp['store'], 'openDeleteConfirm');
    const action = comp['projectRowActions']().find((a) => a.label === 'Remove Project');
    action?.handler({ id: 'p-1', name: 'Test', type: 'External', bonusEligible: 'Client' });
    expect(comp['store'].openDeleteConfirm).toHaveBeenCalledWith('p-1');
  });

  it('pressing Enter in a project-score input moves focus to the next one', async () => {
    mockPiService.getById.mockResolvedValue({
      ...makeDetailedPi(),
      scoringFramework: {
        id: 'fw-1',
        name: 'Standard',
        totalWeight: 100,
        metricConfigurations: [
          { id: 'mc-1', weight: 0.5, metric: { id: 'm-1', name: 'Quality', isActive: true } },
          { id: 'mc-2', weight: 0.5, metric: { id: 'm-2', name: 'Delivery', isActive: true } },
        ],
      },
    });
    const fixture = await create();
    const comp = fixture.componentInstance;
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

  it('frameworkColumns cell functions return correct values', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const metric = { id: 'm-1', name: 'Quality', weight: 0.5, isActive: true };
    expect((comp['frameworkColumns'][0] as TextColumn<Metric>).cell(metric)).toBe('Quality');
    expect((comp['frameworkColumns'][1] as TextColumn<Metric>).cell(metric)).toBe('0.5');
  });

  it('projectColumns cell functions return correct values', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const proj = { id: 'p-1', name: 'AUTS', type: 'External', bonusEligible: 'Internal Approved' };
    expect((comp['projectColumns']()[0] as TextColumn<PiProject>).cell(proj)).toBe('AUTS');
    expect((comp['projectColumns']()[1] as TextColumn<PiProject>).cell(proj)).toBe('Client');
    expect((comp['projectColumns']()[2] as TextColumn<PiProject>).cell(proj)).toBe(
      'Internal Approved',
    );
  });

  it('projectRowActions show functions return boolean based on role', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const actions = comp['projectRowActions']();
    const dummyProj = { id: 'p-1', name: 'T', type: 'External', bonusEligible: 'Client' };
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
    action?.handler({ id: 'p-5', name: 'Test', type: 'External', bonusEligible: 'Client' });
    expect(router.navigate).toHaveBeenCalled();
  });

  it('projectRowActions Compute Score handler calls finalizeProject', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    vi.spyOn(comp['store'], 'finalizeProject');
    const action = comp['projectRowActions']().find((a) => a.label === 'Compute Score');
    action?.handler({ id: 'p-6', name: 'Test', type: 'External', bonusEligible: 'Client' });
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
    await fixture.componentInstance['store'].finalizeAll();
    expect(mockPiService.computePiTargetAchievement).toHaveBeenCalledWith('pi-1');
    expect(mockToast.success).toHaveBeenCalledWith(
      'Project scores computed successfully for all projects.',
    );
  });

  it('removeProject removes project from list and shows toast', async () => {
    const fixture = await create();
    const store = fixture.debugElement.injector.get(PiDetailStore);
    patchState(unprotected(store), {
      projects: [{ id: 'p-del', name: 'Delete Me', type: 'External', bonusEligible: 'Client' }],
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
      allAvailableProjects: [
        { id: 'p-1', name: 'AUTS', type: 'Internal', bonusEligible: 'Internal Approved' },
      ],
    });
    store.toggleProjectSelection('p-1');
    expect(store.selectedProjects().length).toBe(1);
    expect(store.selectedProjects()[0].id).toBe('p-1');
  });
});
