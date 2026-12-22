import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { PiUploadPreviewStore } from './pi-upload-preview.store';
import { UploadPreviewStateService } from '@core/services/upload-preview-state.service';
import { PiService } from '@core/services/pi/pi.service';
import { ToastService } from '@core/services/toast/toast.service';

const makeMockPiService = () => ({
  submitBatchProjectMetricScores: vi.fn().mockResolvedValue({ saved: [], rowErrors: [] }),
  submitBatchProjectPiObjectiveScores: vi.fn().mockResolvedValue({ saved: [], rowErrors: [] }),
});

describe('PiUploadPreviewStore', () => {
  let store: InstanceType<typeof PiUploadPreviewStore>;
  let state: UploadPreviewStateService;
  let router: Router;
  let mockPiService: ReturnType<typeof makeMockPiService>;
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockPiService = makeMockPiService();
    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        PiUploadPreviewStore,
        provideRouter([]),
        { provide: PiService, useValue: mockPiService },
        { provide: ToastService, useValue: mockToast },
        {
          provide: Apollo,
          useValue: {
            query: vi.fn().mockReturnValue(of({})),
            mutate: vi.fn().mockReturnValue(of({})),
          },
        },
      ],
    });

    store = TestBed.inject(PiUploadPreviewStore);
    state = TestBed.inject(UploadPreviewStateService);
    router = TestBed.inject(Router);
  });

  describe('initial state', () => {
    it('isSubmitting is false', () => {
      expect(store.isSubmitting()).toBe(false);
    });

    it('duplicateError is null', () => {
      expect(store.duplicateError()).toBeNull();
    });

    it('scoreConflictCount is null', () => {
      expect(store.scoreConflictCount()).toBeNull();
    });
  });

  describe('computed: piCode, type, rowCount', () => {
    it('reflects UploadPreviewStateService values', () => {
      state.set({
        piId: 'pi-1',
        piCode: 'PI-25.1',
        type: 'project-scores',
        columns: ['Project ID'],
        rows: [{ 'Project ID': 'p1' }, { 'Project ID': 'p2' }],
        fileName: null,
        metrics: [],
        projects: [],
      });
      expect(store.piCode()).toBe('PI-25.1');
      expect(store.type()).toBe('project-scores');
      expect(store.rowCount()).toBe(2);
    });
  });

  describe('computed: errorCount / validCount for pi-objectives', () => {
    beforeEach(() => {
      state.set({
        piId: 'pi-1',
        piCode: 'PI-25.1',
        type: 'pi-objectives',
        columns: ['Project ID', 'Business Value Rank'],
        rows: [
          { 'Project ID': 'p1', 'Business Value Rank': '5' },
          { 'Project ID': 'p2', 'Business Value Rank': '11' },
          { 'Project ID': 'p3', 'Business Value Rank': 'abc' },
        ],
        fileName: null,
        metrics: [],
        projects: [],
      });
    });

    it('counts rows with invalid Business Value as errors', () => {
      expect(store.errorCount()).toBe(2);
    });

    it('counts rows with valid Business Value as valid', () => {
      expect(store.validCount()).toBe(1);
    });
  });

  describe('computed: errorCount is 0 for project-scores type', () => {
    it('returns 0 regardless of row values', () => {
      state.set({
        piId: 'pi-1',
        piCode: 'PI-25.1',
        type: 'project-scores',
        columns: ['Project ID'],
        rows: [{ 'Project ID': 'p1', 'Business Value': 'bad' }],
        fileName: null,
        metrics: [],
        projects: [],
      });
      expect(store.errorCount()).toBe(0);
    });
  });

  describe('computed: tableRows', () => {
    it('assigns id to each row for project-scores', () => {
      state.set({
        piId: 'pi-1',
        piCode: 'PI-25.1',
        type: 'project-scores',
        columns: ['Project ID'],
        rows: [{ 'Project ID': 'p1' }],
        fileName: null,
        metrics: [],
        projects: [],
      });
      const rows = store.tableRows();
      expect(rows[0].id).toBe('0');
      expect(rows[0]['Project ID']).toBe('p1');
    });

    it('adds _status field for pi-objectives rows', () => {
      state.set({
        piId: 'pi-1',
        piCode: 'PI-25.1',
        type: 'pi-objectives',
        columns: ['Project ID', 'Business Value Rank'],
        rows: [
          { 'Project ID': 'p1', 'Business Value Rank': '5' },
          { 'Project ID': 'p2', 'Business Value Rank': '0' },
        ],
        fileName: null,
        metrics: [],
        projects: [],
      });
      const rows = store.tableRows();
      expect(rows[0]['_status']).toBe('Ready');
      expect(rows[1]['_status']).toBe('Error');
    });
  });

  describe('computed: tableColumns', () => {
    it('builds column definitions from state columns', () => {
      state.set({
        piId: 'pi-1',
        piCode: 'PI-25.1',
        type: 'project-scores',
        columns: ['Project ID', 'Quality Score'],
        rows: [],
        fileName: null,
        metrics: [],
        projects: [],
      });
      const cols = store.tableColumns();
      expect(cols[0].header).toBe('Project ID');
      expect(cols[1].header).toBe('Quality Score');
      expect(cols[1].splitHeader).toBe(true);
    });
  });

  describe('computed: statusConfig', () => {
    it('is null for project-scores', () => {
      state.set({
        piId: 'pi-1',
        piCode: 'PI-25.1',
        type: 'project-scores',
        columns: [],
        rows: [],
        fileName: null,
        metrics: [],
        projects: [],
      });
      expect(store.statusConfig()).toBeNull();
    });

    it('is defined for pi-objectives', () => {
      state.set({
        piId: 'pi-1',
        piCode: 'PI-25.1',
        type: 'pi-objectives',
        columns: [],
        rows: [],
        fileName: null,
        metrics: [],
        projects: [],
      });
      const config = store.statusConfig();
      expect(config).not.toBeNull();
      expect(config!.activeValue).toBe('Ready');
    });
  });

  describe('editing the preview', () => {
    beforeEach(() => {
      // A successful save navigates to the PI page, which this spec has no route for.
      vi.spyOn(router, 'navigate').mockResolvedValue(true);
      state.set({
        piId: 'pi-1',
        piCode: 'PI-25.1',
        type: 'pi-objectives',
        columns: ['Project ID', 'Project Name', 'Title', 'Business Value Rank', 'Objective Score'],
        rows: [
          {
            'Project ID': 'p1',
            'Project Name': 'Apollo',
            Title: 'Goal',
            'Business Value Rank': '11',
            'Objective Score': '100%',
          },
        ],
        fileName: 'objectives.xlsx',
        metrics: [],
        projects: [{ id: 'p1', name: 'Apollo' }],
      });
      store.confirmEdit();
    });

    it('lists every column except the project identifiers as editable', () => {
      expect(store.editableColumns()).toEqual(['Title', 'Business Value Rank', 'Objective Score']);
    });

    it('asks before editing: nothing is editable until the user agrees', () => {
      store.stopEditing();

      store.requestEdit();
      expect(store.editPromptOpen()).toBe(true);
      expect(store.isEditing()).toBe(false);

      store.editCell('0', 'Title', 'New goal');
      expect(store.tableRows()[0]['Title']).toBe('Goal');
    });

    it('starts editing once the user agrees to the prompt', () => {
      store.stopEditing();
      store.requestEdit();

      store.confirmEdit();

      expect(store.editPromptOpen()).toBe(false);
      expect(store.isEditing()).toBe(true);
      store.editCell('0', 'Title', 'New goal');
      expect(store.tableRows()[0]['Title']).toBe('New goal');
    });

    it('stays read-only when the user cancels the prompt', () => {
      store.stopEditing();
      store.requestEdit();

      store.cancelEdit();

      expect(store.editPromptOpen()).toBe(false);
      expect(store.isEditing()).toBe(false);
    });

    it('locks the cells again on stopEditing but keeps the edited values', () => {
      store.editCell('0', 'Title', 'New goal');

      store.stopEditing();
      store.editCell('0', 'Title', 'Ignored');

      expect(store.isEditing()).toBe(false);
      expect(store.tableRows()[0]['Title']).toBe('New goal');
    });

    it('does not prompt again while already editing', () => {
      store.requestEdit();

      expect(store.editPromptOpen()).toBe(false);
    });

    it('editCell changes the value shown in the table', () => {
      store.editCell('0', 'Title', 'New goal');
      expect(store.tableRows()[0]['Title']).toBe('New goal');
    });

    it('turns an error row into a ready one once its values are fixed', () => {
      expect(store.errorCount()).toBe(1);
      store.editCell('0', 'Business Value Rank', '5');
      store.editCell('0', 'Objective Score', '100');
      expect(store.errorCount()).toBe(0);
      expect(store.tableRows()[0]['_status']).toBe('Ready');
    });

    it('turns a ready row into an error row when a value becomes invalid', () => {
      store.editCell('0', 'Business Value Rank', '5');
      store.editCell('0', 'Objective Score', '100');
      store.editCell('0', 'Business Value Rank', '0');
      expect(store.errorCount()).toBe(1);
    });

    it('accepts an objective score written with a percent sign', () => {
      expect(state.rows()[0]['Objective Score']).toBe('100%');
      expect(store.errorCount()).toBe(1); // only the rank (11) is wrong
      store.editCell('0', 'Business Value Rank', '5');
      expect(store.errorCount()).toBe(0);
    });

    it('shows an uploaded percent score without the sign', () => {
      expect(state.rows()[0]['Objective Score']).toBe('100%');
      expect(store.tableRows()[0]['Objective Score']).toBe('100');
    });

    it('strips the percent sign from a score that is typed in', () => {
      store.editCell('0', 'Objective Score', '85%');
      expect(state.rows()[0]['Objective Score']).toBe('85');
      expect(store.tableRows()[0]['Objective Score']).toBe('85');
    });

    it('does not strip a percent sign from other columns', () => {
      store.editCell('0', 'Title', '50% faster');
      expect(state.rows()[0]['Title']).toBe('50% faster');
    });

    it('still rejects a percent score outside 0-100', () => {
      store.editCell('0', 'Business Value Rank', '5');
      store.editCell('0', 'Objective Score', '120%');
      expect(store.errorCount()).toBe(1);
    });

    it('submits a percent score as a plain number, not 0', async () => {
      store.editCell('0', 'Business Value Rank', '5');
      store.editCell('0', 'Objective Score', '85%');

      await store.save();

      const inputs = mockPiService.submitBatchProjectPiObjectiveScores.mock.calls[0][0] as Array<{
        objectives: Array<{ achievementScore: number }>;
      }>;
      expect(inputs[0].objectives[0].achievementScore).toBe(85);
    });

    it('ignores edits to Project ID and Project Name', () => {
      store.editCell('0', 'Project ID', 'other');
      store.editCell('0', 'Project Name', 'Other');
      expect(state.rows()[0]['Project ID']).toBe('p1');
      expect(state.rows()[0]['Project Name']).toBe('Apollo');
    });

    it('ignores an unknown column or a bad row id', () => {
      store.editCell('0', 'Nope', 'x');
      store.editCell('abc', 'Title', 'x');
      expect(state.rows()[0]['Title']).toBe('Goal');
    });

    it('ignores edits while a save is in progress', () => {
      store.editCell('0', 'Business Value Rank', '5');
      store.editCell('0', 'Objective Score', '80');
      mockPiService.submitBatchProjectPiObjectiveScores.mockReturnValue(new Promise(() => {}));
      void store.save();
      expect(store.isSubmitting()).toBe(true);
      store.editCell('0', 'Title', 'x');
      expect(state.rows()[0]['Title']).toBe('Goal');
    });

    it('saves the edited values', async () => {
      store.editCell('0', 'Business Value Rank', '5');
      store.editCell('0', 'Objective Score', '80');
      store.editCell('0', 'Title', 'Edited goal');

      await store.save();

      expect(mockPiService.submitBatchProjectPiObjectiveScores).toHaveBeenCalledWith(
        [
          {
            projectId: 'p1',
            piPeriodId: 'pi-1',
            objectives: [
              {
                objective: 'Edited goal',
                businessValueRank: 5,
                achievementScore: 80,
                businessValue: undefined,
                description: undefined,
              },
            ],
          },
        ],
        { fileName: 'objectives.xlsx' },
        undefined,
      );
    });
  });

  describe('cancelDuplicate()', () => {
    it('clears duplicateError and isSubmitting', () => {
      store.cancelDuplicate();
      expect(store.duplicateError()).toBeNull();
      expect(store.isSubmitting()).toBe(false);
    });
  });

  describe('changeFile()', () => {
    it('clears state and navigates back with openUpload query param', () => {
      state.set({
        piId: 'pi-1',
        piCode: 'PI-25.1',
        type: 'project-scores',
        columns: [],
        rows: [],
        fileName: null,
        metrics: [],
        projects: [],
      });
      const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
      store.changeFile();
      expect(navigateSpy).toHaveBeenCalledWith(['/pi', 'pi-1'], {
        queryParams: { openUpload: 'project-scores' },
      });
    });
  });

  describe('save() — project-scores success', () => {
    it('calls submitBatchProjectMetricScores and shows success toast', async () => {
      state.set({
        piId: 'pi-1',
        piCode: 'PI-25.1',
        type: 'project-scores',
        columns: ['Project ID'],
        rows: [{ 'Project ID': 'p1' }],
        fileName: 'f.xlsx',
        metrics: [{ id: 'm-1', name: 'Quality' }],
        projects: [],
      });
      vi.spyOn(router, 'navigate').mockResolvedValue(true);

      await store.save();

      expect(mockPiService.submitBatchProjectMetricScores).toHaveBeenCalledWith(
        'pi-1',
        expect.any(Array),
        { fileName: 'f.xlsx' },
        undefined,
      );
      expect(mockToast.success).toHaveBeenCalledWith('Score Upload successful');
    });
  });

  describe('save() — project-scores: score conflict detection', () => {
    const setup = (): void => {
      state.set({
        piId: 'pi-1',
        piCode: 'PI-25.1',
        type: 'project-scores',
        columns: ['Project ID'],
        rows: [{ 'Project ID': 'p1' }],
        fileName: null,
        metrics: [{ id: 'm-1', name: 'Quality' }],
        projects: [],
      });
    };

    it('sets scoreConflictCount instead of toasting when scores already exist', async () => {
      setup();
      mockPiService.submitBatchProjectMetricScores.mockResolvedValue({
        saved: [],
        rowErrors: [{ rowIndex: 0, projectId: 'p1', messages: ['already exist and were skipped'] }],
      });

      await store.save();

      expect(store.scoreConflictCount()).toBe(1);
      expect(mockToast.error).not.toHaveBeenCalled();
      expect(store.isSubmitting()).toBe(false);
    });

    it('confirmScoreConflict() clears the conflict and resubmits with force: true', async () => {
      setup();
      mockPiService.submitBatchProjectMetricScores
        .mockResolvedValueOnce({
          saved: [],
          rowErrors: [{ rowIndex: 0, projectId: 'p1', messages: ['already exist'] }],
        })
        .mockResolvedValueOnce({ saved: [{}], rowErrors: [] });
      vi.spyOn(router, 'navigate').mockResolvedValue(true);

      await store.save();
      expect(store.scoreConflictCount()).toBe(1);

      await store.confirmScoreConflict();

      expect(store.scoreConflictCount()).toBeNull();
      expect(mockPiService.submitBatchProjectMetricScores).toHaveBeenLastCalledWith(
        'pi-1',
        expect.any(Array),
        undefined,
        true,
      );
      expect(mockToast.success).toHaveBeenCalledWith('Score Upload successful');
    });

    it('falls back to the toast when force resubmission still returns row errors', async () => {
      setup();
      mockPiService.submitBatchProjectMetricScores.mockResolvedValue({
        saved: [],
        rowErrors: [{ rowIndex: 0, projectId: 'p1', messages: ['Some other error'] }],
      });

      await store.confirmScoreConflict();

      expect(mockToast.error).toHaveBeenCalledWith(
        '1 project(s) could not be saved. Scores may already exist for this PI period.',
      );
    });
  });

  describe('cancelScoreConflict()', () => {
    it('clears scoreConflictCount and isSubmitting', () => {
      store.cancelScoreConflict();
      expect(store.scoreConflictCount()).toBeNull();
      expect(store.isSubmitting()).toBe(false);
    });
  });

  describe('save() — skips when no piId', () => {
    it('does not call the service when piId is empty', async () => {
      state.clear();
      await store.save();
      expect(mockPiService.submitBatchProjectMetricScores).not.toHaveBeenCalled();
    });
  });

  describe('save() — generic error', () => {
    it('shows error toast on non-duplicate failure', async () => {
      state.set({
        piId: 'pi-1',
        piCode: 'PI-25.1',
        type: 'project-scores',
        columns: ['Project ID'],
        rows: [{ 'Project ID': 'p1' }],
        fileName: null,
        metrics: [],
        projects: [],
      });
      mockPiService.submitBatchProjectMetricScores.mockRejectedValue(new Error('Network error'));

      await store.save();

      expect(mockToast.error).toHaveBeenCalledWith(
        'Failed to submit scores. Please check the data and try again.',
      );
      expect(store.isSubmitting()).toBe(false);
    });
  });

  describe('save() — pi-objectives: all rows invalid', () => {
    it('shows error toast and does not call service', async () => {
      state.set({
        piId: 'pi-1',
        piCode: 'PI-25.1',
        type: 'pi-objectives',
        columns: ['Project ID', 'Business Value Rank', 'Objective Score', 'Objective'],
        rows: [
          {
            'Project ID': 'p1',
            'Business Value Rank': '0',
            'Objective Score': '50',
            Objective: 'O1',
          },
          {
            'Project ID': 'p2',
            'Business Value Rank': '11',
            'Objective Score': '50',
            Objective: 'O2',
          },
        ],
        fileName: null,
        metrics: [],
        projects: [],
      });

      await store.save();

      expect(mockPiService.submitBatchProjectPiObjectiveScores).not.toHaveBeenCalled();
      expect(mockToast.error).toHaveBeenCalledWith(
        'No valid rows to save. Please fix the errors and try again.',
      );
      expect(store.isSubmitting()).toBe(false);
    });
  });

  describe('save() — pi-objectives: server returns row errors', () => {
    it('shows error toast and stays on page when all rows fail server validation', async () => {
      state.set({
        piId: 'pi-1',
        piCode: 'PI-25.1',
        type: 'pi-objectives',
        columns: ['Project ID', 'Business Value Rank', 'Objective Score', 'Objective'],
        rows: [
          {
            'Project ID': 'p1',
            'Business Value Rank': '5',
            'Objective Score': '80',
            Objective: 'O1',
          },
        ],
        fileName: null,
        metrics: [],
        projects: [],
      });
      mockPiService.submitBatchProjectPiObjectiveScores.mockResolvedValue({
        saved: [],
        rowErrors: [
          {
            rowIndex: 0,
            projectId: 'p1',
            businessValueRank: 5,
            achievementScore: 80,
            messages: ['Invalid objective'],
          },
        ],
      });
      vi.spyOn(router, 'navigate').mockResolvedValue(true);

      await store.save();

      expect(mockToast.success).not.toHaveBeenCalled();
      expect(mockToast.error).toHaveBeenCalledWith(
        '1 row(s) could not be saved. Please check the data and try again.',
      );
      expect(store.isSubmitting()).toBe(false);
    });

    it('shows partial success toast when some rows save and some fail', async () => {
      state.set({
        piId: 'pi-1',
        piCode: 'PI-25.1',
        type: 'pi-objectives',
        columns: ['Project ID', 'Business Value Rank', 'Objective Score', 'Objective'],
        rows: [
          {
            'Project ID': 'p1',
            'Business Value Rank': '5',
            'Objective Score': '80',
            Objective: 'O1',
          },
          {
            'Project ID': 'p2',
            'Business Value Rank': '3',
            'Objective Score': '60',
            Objective: 'O2',
          },
        ],
        fileName: null,
        metrics: [],
        projects: [],
      });
      mockPiService.submitBatchProjectPiObjectiveScores.mockResolvedValue({
        saved: [
          {
            id: 's1',
            project: { id: 'p1', name: 'Proj 1' },
            piPeriod: { id: 'pi-1' },
            createdAt: '',
            updatedAt: '',
            batchImportRecord: null,
          },
        ],
        rowErrors: [
          {
            rowIndex: 1,
            projectId: 'p2',
            businessValueRank: 3,
            achievementScore: 60,
            messages: ['Error'],
          },
        ],
      });
      vi.spyOn(router, 'navigate').mockResolvedValue(true);

      await store.save();

      expect(mockToast.success).toHaveBeenCalledWith('1 objective(s) saved successfully.');
      expect(mockToast.error).toHaveBeenCalledWith(
        '1 row(s) could not be saved. Please check the data and try again.',
      );
      expect(store.isSubmitting()).toBe(false);
    });
  });

  describe('save() — pi-objectives: all rows valid, no server errors', () => {
    it('shows success toast and navigates to objectives-submitted', async () => {
      state.set({
        piId: 'pi-1',
        piCode: 'PI-25.1',
        type: 'pi-objectives',
        columns: ['Project ID', 'Business Value Rank', 'Objective Score', 'Objective'],
        rows: [
          {
            'Project ID': 'p1',
            'Business Value Rank': '5',
            'Objective Score': '80',
            Objective: 'O1',
          },
        ],
        fileName: 'scores.xlsx',
        metrics: [],
        projects: [],
      });
      mockPiService.submitBatchProjectPiObjectiveScores.mockResolvedValue({
        saved: [
          {
            id: 's1',
            project: { id: 'p1', name: 'Proj 1' },
            piPeriod: { id: 'pi-1' },
            createdAt: '',
            updatedAt: '',
            batchImportRecord: null,
          },
        ],
        rowErrors: [],
      });
      const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

      await store.save();

      expect(mockPiService.submitBatchProjectPiObjectiveScores).toHaveBeenCalledWith(
        expect.any(Array),
        { fileName: 'scores.xlsx' },
        undefined,
      );
      expect(mockToast.success).toHaveBeenCalledWith('PI objective scores submitted successfully.');
      expect(navigateSpy).toHaveBeenCalledWith(['/pi', 'pi-1'], {
        queryParams: { tab: 'project-scores' },
      });
    });
  });
});
