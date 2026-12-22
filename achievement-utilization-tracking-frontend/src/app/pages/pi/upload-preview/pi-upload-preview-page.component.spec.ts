import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { PiUploadPreviewPageComponent } from './pi-upload-preview-page.component';
import { PiService } from '@core/services/pi/pi.service';
import { ToastService } from '@core/services/toast/toast.service';
import { UploadPreviewStateService } from '@core/services/upload-preview-state.service';

const mockPiService = {
  submitBatchProjectMetricScores: vi.fn().mockResolvedValue({ saved: [], rowErrors: [] }),
  submitBatchProjectPiObjectiveScores: vi.fn().mockResolvedValue(undefined),
};
const mockToast = { success: vi.fn(), error: vi.fn() };
const mockApollo = {
  query: vi.fn().mockReturnValue(of({})),
  mutate: vi.fn().mockReturnValue(of({})),
};

describe('PiUploadPreviewPageComponent', () => {
  let fixture: ComponentFixture<PiUploadPreviewPageComponent>;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [PiUploadPreviewPageComponent],
      providers: [
        provideRouter([]),
        { provide: PiService, useValue: mockPiService },
        { provide: ToastService, useValue: mockToast },
        { provide: Apollo, useValue: mockApollo },
      ],
    });
    fixture = TestBed.createComponent(PiUploadPreviewPageComponent);
  });

  it('should create', () => {
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('injects PiUploadPreviewStore', () => {
    fixture.detectChanges();
    expect(fixture.componentInstance['store']).toBeTruthy();
  });

  it('store exposes type signal', () => {
    fixture.detectChanges();
    const store = fixture.componentInstance['store'];
    expect(store.type()).toBeNull();
  });

  it('store exposes rowCount signal', () => {
    fixture.detectChanges();
    const store = fixture.componentInstance['store'];
    expect(store.rowCount()).toBe(0);
  });

  it('store exposes errorCount and validCount signals', () => {
    fixture.detectChanges();
    const store = fixture.componentInstance['store'];
    expect(store.errorCount()).toBe(0);
    expect(store.validCount()).toBe(0);
  });

  describe('isBvInvalid()', () => {
    beforeEach(() => fixture.detectChanges());

    it('returns false for a valid business value', () => {
      const row = { id: '1', 'Business Value Rank': '5' };
      expect(fixture.componentInstance['isBvInvalid'](row)).toBe(false);
    });

    it('returns true for a value below 1', () => {
      expect(
        fixture.componentInstance['isBvInvalid']({ id: '1', 'Business Value Rank': '0' }),
      ).toBe(true);
    });

    it('returns true for a value above 10', () => {
      expect(
        fixture.componentInstance['isBvInvalid']({ id: '1', 'Business Value Rank': '11' }),
      ).toBe(true);
    });

    it('returns true for a non-numeric value', () => {
      expect(
        fixture.componentInstance['isBvInvalid']({ id: '1', 'Business Value Rank': 'abc' }),
      ).toBe(true);
    });
  });

  describe('isOsInvalid()', () => {
    beforeEach(() => fixture.detectChanges());

    it('returns false when objective score is empty', () => {
      expect(fixture.componentInstance['isOsInvalid']({ id: '1', 'Objective Score': '' })).toBe(
        false,
      );
    });

    it('returns false for a valid score within 0-100', () => {
      expect(fixture.componentInstance['isOsInvalid']({ id: '1', 'Objective Score': '75' })).toBe(
        false,
      );
    });

    it('returns true for a score above 100', () => {
      expect(fixture.componentInstance['isOsInvalid']({ id: '1', 'Objective Score': '101' })).toBe(
        true,
      );
    });

    it('returns true for a negative score', () => {
      expect(fixture.componentInstance['isOsInvalid']({ id: '1', 'Objective Score': '-1' })).toBe(
        true,
      );
    });

    it('returns true for a non-numeric score', () => {
      expect(fixture.componentInstance['isOsInvalid']({ id: '1', 'Objective Score': 'bad' })).toBe(
        true,
      );
    });
  });
});

describe('PiUploadPreviewPageComponent: editing the preview', () => {
  let fixture: ComponentFixture<PiUploadPreviewPageComponent>;
  let state: UploadPreviewStateService;

  const inputs = (): HTMLInputElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('tbody input')) as HTMLInputElement[];
  const inputFor = (label: string): HTMLInputElement =>
    inputs().find((el) => el.getAttribute('aria-label') === label)!;
  const type = (el: HTMLInputElement, value: string): void => {
    el.value = value;
    el.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const buttonLabelled = (label: string, root = 'auts-button'): HTMLButtonElement | undefined =>
    (
      Array.from(fixture.nativeElement.querySelectorAll(`${root} button`)) as HTMLButtonElement[]
    ).find((button) => button.textContent?.trim() === label);
  const click = (button: HTMLButtonElement | undefined): void => {
    button?.click();
    fixture.detectChanges();
  };
  const promptOpen = (): boolean => !!fixture.nativeElement.querySelector('auts-modal dialog');
  const startEditing = (): void => {
    click(buttonLabelled('Edit'));
    click(buttonLabelled('Edit', 'auts-modal'));
  };

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [PiUploadPreviewPageComponent],
      providers: [
        provideRouter([]),
        { provide: PiService, useValue: mockPiService },
        { provide: ToastService, useValue: mockToast },
        { provide: Apollo, useValue: mockApollo },
      ],
    });
    state = TestBed.inject(UploadPreviewStateService);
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
    fixture = TestBed.createComponent(PiUploadPreviewPageComponent);
    fixture.detectChanges();
    fixture.detectChanges();
    startEditing();
  });

  it('shows an input for each editable column but not for the project columns', () => {
    const labels = inputs().map((el) => el.getAttribute('aria-label'));
    expect(labels).toEqual(['Edit Title', 'Edit Business Value Rank', 'Edit Objective Score']);
  });

  it('fills each input with the uploaded value', () => {
    expect(inputFor('Edit Title').value).toBe('Goal');
    expect(inputFor('Edit Business Value Rank').value).toBe('11');
  });

  it('typing in a cell updates the previewed file', () => {
    type(inputFor('Edit Title'), 'Edited');
    expect(state.rows()[0]['Title']).toBe('Edited');
  });

  it('keeps the same input element while typing so focus is not lost', () => {
    const before = inputFor('Edit Title');
    type(before, 'Edited');
    expect(inputFor('Edit Title')).toBe(before);
  });

  it('flags an invalid value and clears the flag once it is fixed', () => {
    expect(inputFor('Edit Business Value Rank').className).toContain('border-brandError-700');
    type(inputFor('Edit Business Value Rank'), '5');
    expect(inputFor('Edit Business Value Rank').className).not.toContain('border-brandError-700');
  });

  it('shows an uploaded score without its percent sign and does not flag it', () => {
    expect(inputFor('Edit Objective Score').value).toBe('100');
    expect(inputFor('Edit Objective Score').className).not.toContain('border-brandError-700');
  });

  it('removes a percent sign as soon as it is typed', () => {
    type(inputFor('Edit Objective Score'), '85%');
    expect(inputFor('Edit Objective Score').value).toBe('85');
    expect(state.rows()[0]['Objective Score']).toBe('85');
  });

  it('removes the sign even when the stored score does not change', () => {
    type(inputFor('Edit Objective Score'), '85');
    type(inputFor('Edit Objective Score'), '85%');
    expect(inputFor('Edit Objective Score').value).toBe('85');
  });

  it('moves the row from Error to Ready once every value is valid', () => {
    expect(fixture.nativeElement.textContent).toContain('Error');
    type(inputFor('Edit Business Value Rank'), '5');
    type(inputFor('Edit Objective Score'), '100');
    expect(fixture.nativeElement.textContent).toContain('Ready');
    expect(fixture.nativeElement.textContent).not.toContain('Error');
  });

  describe('the edit prompt', () => {
    beforeEach(() => click(buttonLabelled('Done Editing')));

    it('shows the values read-only until the user agrees to edit', () => {
      expect(inputs()).toHaveLength(0);
      expect(fixture.nativeElement.textContent).toContain('Goal');
      expect(buttonLabelled('Edit')).toBeTruthy();
    });

    it('asks the user before the values can be edited', () => {
      click(buttonLabelled('Edit'));

      expect(promptOpen()).toBe(true);
      expect(fixture.nativeElement.textContent).toContain('Edit Uploaded Values?');
      expect(inputs()).toHaveLength(0);
    });

    it('opens the cells for editing once the user confirms', () => {
      startEditing();

      expect(promptOpen()).toBe(false);
      expect(inputs()).toHaveLength(3);
      expect(buttonLabelled('Done Editing')).toBeTruthy();
    });

    it('leaves the cells read-only when the user cancels', () => {
      click(buttonLabelled('Edit'));
      click(buttonLabelled('Cancel', 'auts-modal'));

      expect(promptOpen()).toBe(false);
      expect(inputs()).toHaveLength(0);
      expect(buttonLabelled('Edit')).toBeTruthy();
    });

    it('locks the cells again on Done Editing and keeps what was typed', () => {
      startEditing();
      type(inputFor('Edit Title'), 'Edited');

      click(buttonLabelled('Done Editing'));

      expect(inputs()).toHaveLength(0);
      expect(fixture.nativeElement.textContent).toContain('Edited');
      expect(state.rows()[0]['Title']).toBe('Edited');
    });
  });
});
