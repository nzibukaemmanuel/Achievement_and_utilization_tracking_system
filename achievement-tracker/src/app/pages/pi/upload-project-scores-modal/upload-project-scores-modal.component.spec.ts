import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { UploadProjectScoresModalComponent } from './upload-project-scores-modal.component';

describe('UploadProjectScoresModalComponent', () => {
  const create = () => {
    const fixture = TestBed.configureTestingModule({
      imports: [UploadProjectScoresModalComponent],
      providers: [provideRouter([])],
    }).createComponent(UploadProjectScoresModalComponent);
    fixture.detectChanges();
    return fixture;
  };

  it('renders without error', () => {
    expect(() => create()).not.toThrow();
  });

  it('initialises with no selected file', () => {
    const fixture = create();
    expect(fixture.componentInstance['selectedFile']()).toBeNull();
  });

  it('initialises with isDragOver false', () => {
    const fixture = create();
    expect(fixture.componentInstance['isDragOver']()).toBe(false);
  });

  it('onDragLeave sets isDragOver to false', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['isDragOver'].set(true);
    comp['onDragLeave']();
    expect(comp['isDragOver']()).toBe(false);
  });

  it('onDrop sets isDragOver to false and stores the file', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const file = new File(['content'], 'scores.csv', { type: 'text/csv' });
    const event = {
      preventDefault: vi.fn(),
      dataTransfer: { files: [file] },
    } as unknown as DragEvent;

    comp['onDrop'](event);
    expect(comp['isDragOver']()).toBe(false);
    expect(comp['selectedFile']()).toBe(file);
  });

  it('onDrop with no file does not change selectedFile', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const event = {
      preventDefault: vi.fn(),
      dataTransfer: { files: [] },
    } as unknown as DragEvent;
    comp['onDrop'](event);
    expect(comp['selectedFile']()).toBeNull();
  });

  it('onDragOver sets isDragOver to true', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const event = { preventDefault: vi.fn() } as unknown as DragEvent;
    comp['onDragOver'](event);
    expect(comp['isDragOver']()).toBe(true);
  });

  it('onFileInput stores the selected file', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const file = new File(['data'], 'upload.xlsx');
    const input = { files: [file] } as unknown as HTMLInputElement;
    comp['onFileInput']({ target: input } as unknown as Event);
    expect(comp['selectedFile']()).toBe(file);
  });

  it('onFileInput with no file does not change selectedFile', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const input = { files: [] } as unknown as HTMLInputElement;
    comp['onFileInput']({ target: input } as unknown as Event);
    expect(comp['selectedFile']()).toBeNull();
  });

  it('onSave emits the confirmed output with the selected file', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const file = new File(['data'], 'upload.xlsx');
    comp['selectedFile'].set(file);

    const emitted: (File | null)[] = [];
    comp.confirmed.subscribe((v) => emitted.push(v));
    comp['onSave']();

    expect(emitted).toEqual([file]);
  });

  it('onCancel emits the cancelled output', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    let cancelled = false;
    comp.cancelled.subscribe(() => (cancelled = true));
    comp['onCancel']();
    expect(cancelled).toBe(true);
  });
});
