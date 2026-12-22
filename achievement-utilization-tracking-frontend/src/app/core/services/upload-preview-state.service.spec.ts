import { TestBed } from '@angular/core/testing';
import { UploadPreviewStateService } from './upload-preview-state.service';

describe('UploadPreviewStateService', () => {
  let service: UploadPreviewStateService;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(UploadPreviewStateService);
  });

  describe('initial state', () => {
    it('has empty preview signals', () => {
      expect(service.piId()).toBe('');
      expect(service.piCode()).toBe('');
      expect(service.type()).toBeNull();
      expect(service.columns()).toEqual([]);
      expect(service.rows()).toEqual([]);
      expect(service.fileName()).toBeNull();
      expect(service.metrics()).toEqual([]);
    });

    it('has empty submitted signals', () => {
      expect(service.submittedPiId()).toBe('');
      expect(service.submittedPiCode()).toBe('');
      expect(service.submittedColumns()).toEqual([]);
      expect(service.submittedRows()).toEqual([]);
    });
  });

  describe('set()', () => {
    it('updates all preview signals', () => {
      service.set({
        piId: 'pi-1',
        piCode: 'PI-25.1',
        type: 'project-scores',
        columns: ['Project ID', 'Quality'],
        rows: [{ 'Project ID': 'p-1', Quality: '80' }],
        fileName: 'scores.xlsx',
        metrics: [{ id: 'm-1', name: 'Quality' }],
        projects: [],
      });

      expect(service.piId()).toBe('pi-1');
      expect(service.piCode()).toBe('PI-25.1');
      expect(service.type()).toBe('project-scores');
      expect(service.columns()).toEqual(['Project ID', 'Quality']);
      expect(service.rows()).toEqual([{ 'Project ID': 'p-1', Quality: '80' }]);
      expect(service.fileName()).toBe('scores.xlsx');
      expect(service.metrics()).toEqual([{ id: 'm-1', name: 'Quality' }]);
    });

    it('accepts null fileName', () => {
      service.set({
        piId: 'pi-1',
        piCode: 'PI-25.1',
        type: 'pi-objectives',
        columns: [],
        rows: [],
        fileName: null,
        metrics: [],
        projects: [],
      });
      expect(service.fileName()).toBeNull();
    });
  });

  describe('updateCell()', () => {
    const load = (): void =>
      service.set({
        piId: 'pi-1',
        piCode: 'PI-25.1',
        type: 'pi-objectives',
        columns: ['Project Name', 'Title'],
        rows: [
          { 'Project Name': 'Apollo', Title: 'First' },
          { 'Project Name': 'Borealis', Title: 'Second' },
        ],
        fileName: 'objectives.xlsx',
        metrics: [],
        projects: [],
      });

    it('changes only the targeted cell', () => {
      load();
      service.updateCell(1, 'Title', 'Changed');
      expect(service.rows()).toEqual([
        { 'Project Name': 'Apollo', Title: 'First' },
        { 'Project Name': 'Borealis', Title: 'Changed' },
      ]);
    });

    it('does not mutate the previous rows array', () => {
      load();
      const before = service.rows();
      service.updateCell(0, 'Title', 'Changed');
      expect(before[0]['Title']).toBe('First');
    });

    it('saves the edit to the session copy', () => {
      load();
      service.updateCell(0, 'Title', 'Changed');
      const saved = JSON.parse(sessionStorage.getItem('auts_upload_preview') ?? '{}') as {
        rows: Record<string, string>[];
        fileName: string;
      };
      expect(saved.rows[0]['Title']).toBe('Changed');
      expect(saved.fileName).toBe('objectives.xlsx');
    });

    it('keeps the edit after the service is recreated from the session', () => {
      load();
      service.updateCell(0, 'Title', 'Changed');
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({});
      expect(TestBed.inject(UploadPreviewStateService).rows()[0]['Title']).toBe('Changed');
    });

    it('ignores an unknown row or column', () => {
      load();
      service.updateCell(5, 'Title', 'x');
      service.updateCell(-1, 'Title', 'x');
      service.updateCell(0, 'Nope', 'x');
      expect(service.rows()[0]).toEqual({ 'Project Name': 'Apollo', Title: 'First' });
    });
  });

  describe('clear()', () => {
    it('resets all preview signals to defaults', () => {
      service.set({
        piId: 'pi-1',
        piCode: 'PI-25.1',
        type: 'project-scores',
        columns: ['Col'],
        rows: [{ Col: 'val' }],
        fileName: 'f.xlsx',
        metrics: [{ id: 'm-1', name: 'Q' }],
        projects: [],
      });

      service.clear();

      expect(service.piId()).toBe('');
      expect(service.piCode()).toBe('');
      expect(service.type()).toBeNull();
      expect(service.columns()).toEqual([]);
      expect(service.rows()).toEqual([]);
      expect(service.fileName()).toBeNull();
      expect(service.metrics()).toEqual([]);
    });

    it('does NOT reset submitted signals', () => {
      service.setSubmitted({
        piId: 'pi-2',
        piCode: 'PI-25.2',
        columns: ['Objective'],
        rows: [{ Objective: 'Goal' }],
      });

      service.clear();

      expect(service.submittedPiId()).toBe('pi-2');
      expect(service.submittedPiCode()).toBe('PI-25.2');
      expect(service.submittedColumns()).toEqual(['Objective']);
      expect(service.submittedRows()).toEqual([{ Objective: 'Goal' }]);
    });
  });

  describe('setSubmitted()', () => {
    it('updates all submitted signals', () => {
      service.setSubmitted({
        piId: 'pi-3',
        piCode: 'PI-25.3',
        columns: ['Objective', 'Business Value'],
        rows: [{ Objective: 'O1', 'Business Value': '8' }],
      });

      expect(service.submittedPiId()).toBe('pi-3');
      expect(service.submittedPiCode()).toBe('PI-25.3');
      expect(service.submittedColumns()).toEqual(['Objective', 'Business Value']);
      expect(service.submittedRows()).toEqual([{ Objective: 'O1', 'Business Value': '8' }]);
    });
  });
});
