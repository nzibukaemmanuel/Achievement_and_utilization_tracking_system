import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { UploadScoresPreviewModalComponent } from './upload-scores-preview-modal.component';
import type { TextColumn } from '@core/types/table.types';

describe('UploadScoresPreviewModalComponent', () => {
  let fixture: ComponentFixture<UploadScoresPreviewModalComponent>;
  let component: UploadScoresPreviewModalComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [UploadScoresPreviewModalComponent],
      providers: [provideRouter([])],
    });
    fixture = TestBed.createComponent(UploadScoresPreviewModalComponent);
    fixture.componentRef.setInput('type', 'project-scores');
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('title()', () => {
    it('returns "Project Scores" for project-scores type', () => {
      fixture.componentRef.setInput('type', 'project-scores');
      expect(component['title']()).toBe('Project Scores');
    });

    it('returns "PI Objective scores" for pi-objectives type', () => {
      fixture.componentRef.setInput('type', 'pi-objectives');
      expect(component['title']()).toBe('PI Objective scores');
    });
  });

  describe('step()', () => {
    it('returns "upload" when no rows and no parseError', () => {
      expect(component['step']()).toBe('upload');
    });

    it('returns "preview" when previewRows has entries', () => {
      fixture.componentRef.setInput('previewRows', [{ Name: 'AUTS' }]);
      expect(component['step']()).toBe('preview');
    });

    it('returns "preview" when parseError is set', () => {
      fixture.componentRef.setInput('parseError', 'Invalid file');
      expect(component['step']()).toBe('preview');
    });
  });

  describe('tableRows()', () => {
    it('adds a numeric string id to each row', () => {
      fixture.componentRef.setInput('previewRows', [{ Name: 'Alpha' }, { Name: 'Beta' }]);
      const rows = component['tableRows']();
      expect(rows).toEqual([
        { Name: 'Alpha', id: '0' },
        { Name: 'Beta', id: '1' },
      ]);
    });

    it('returns empty array when no rows provided', () => {
      expect(component['tableRows']()).toEqual([]);
    });
  });

  describe('tableColumns()', () => {
    it('maps column names to TableColumn definitions', () => {
      fixture.componentRef.setInput('previewColumns', ['Project Name', 'Score']);
      const cols = component['tableColumns']();
      expect(cols).toHaveLength(2);
      expect(cols[0].header).toBe('Project Name');
      expect(cols[1].header).toBe('Score');
    });

    it('cell accessor returns row value or fallback dash', () => {
      fixture.componentRef.setInput('previewColumns', ['Score']);
      const [col] = component['tableColumns']();
      expect(
        (col as TextColumn<Record<string, string> & { id: string }>).cell({ Score: '90', id: '0' }),
      ).toBe('90');
      expect((col as TextColumn<Record<string, string> & { id: string }>).cell({ id: '0' })).toBe(
        '—',
      );
    });
  });

  describe('onDragOver()', () => {
    it('calls preventDefault and sets isDragOver to true', () => {
      const event = { preventDefault: vi.fn() } as unknown as DragEvent;
      component['onDragOver'](event);
      expect(event.preventDefault).toHaveBeenCalled();
      expect(component['isDragOver']()).toBe(true);
    });
  });

  describe('onDragLeave()', () => {
    it('sets isDragOver to false', () => {
      component['isDragOver'].set(true);
      component['onDragLeave']();
      expect(component['isDragOver']()).toBe(false);
    });
  });

  describe('onDrop()', () => {
    it('emits fileSelected with the dropped file', () => {
      const file = new File([''], 'upload.csv');
      const emitted: File[] = [];
      component.fileSelected.subscribe((f) => emitted.push(f));
      const event = {
        preventDefault: vi.fn(),
        dataTransfer: { files: [file] },
      } as unknown as DragEvent;
      component['onDrop'](event);
      expect(emitted).toEqual([file]);
      expect(component['isDragOver']()).toBe(false);
    });

    it('does not emit when no file in drop', () => {
      const emitted: File[] = [];
      component.fileSelected.subscribe((f) => emitted.push(f));
      const event = {
        preventDefault: vi.fn(),
        dataTransfer: { files: [] },
      } as unknown as DragEvent;
      component['onDrop'](event);
      expect(emitted).toHaveLength(0);
    });

    it('does not emit when dataTransfer is null', () => {
      const emitted: File[] = [];
      component.fileSelected.subscribe((f) => emitted.push(f));
      const event = {
        preventDefault: vi.fn(),
        dataTransfer: null,
      } as unknown as DragEvent;
      component['onDrop'](event);
      expect(emitted).toHaveLength(0);
    });
  });

  describe('onFileInput()', () => {
    it('emits fileSelected when a file is chosen', () => {
      const file = new File([''], 'data.xlsx');
      const emitted: File[] = [];
      component.fileSelected.subscribe((f) => emitted.push(f));
      component['onFileInput']({
        target: { files: [file] } as unknown as HTMLInputElement,
      } as unknown as Event);
      expect(emitted).toEqual([file]);
    });

    it('does not emit when no file is chosen', () => {
      const emitted: File[] = [];
      component.fileSelected.subscribe((f) => emitted.push(f));
      component['onFileInput']({
        target: { files: [] } as unknown as HTMLInputElement,
      } as unknown as Event);
      expect(emitted).toHaveLength(0);
    });
  });
});
