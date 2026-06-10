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
  submitBatchProjectPiObjectiveScores: vi.fn().mockResolvedValue(undefined),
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
        columns: ['Project ID', 'Business Value'],
        rows: [
          { 'Project ID': 'p1', 'Business Value': '5' },
          { 'Project ID': 'p2', 'Business Value': '11' },
          { 'Project ID': 'p3', 'Business Value': 'abc' },
        ],
        fileName: null,
        metrics: [],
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
        columns: ['Project ID', 'Business Value'],
        rows: [
          { 'Project ID': 'p1', 'Business Value': '5' },
          { 'Project ID': 'p2', 'Business Value': '0' },
        ],
        fileName: null,
        metrics: [],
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
      });
      const config = store.statusConfig();
      expect(config).not.toBeNull();
      expect(config!.activeValue).toBe('Ready');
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

  describe('save() — skips when no piId', () => {
    it('does not call the service when piId is empty', async () => {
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
      });
      mockPiService.submitBatchProjectMetricScores.mockRejectedValue(new Error('Network error'));

      await store.save();

      expect(mockToast.error).toHaveBeenCalledWith(
        'Failed to submit scores. Please check the data and try again.',
      );
      expect(store.isSubmitting()).toBe(false);
    });
  });
});
