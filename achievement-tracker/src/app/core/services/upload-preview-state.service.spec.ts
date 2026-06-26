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
