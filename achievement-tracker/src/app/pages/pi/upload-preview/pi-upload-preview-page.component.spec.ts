import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { PiUploadPreviewPageComponent } from './pi-upload-preview-page.component';
import { PiService } from '@core/services/pi/pi.service';
import { ToastService } from '@core/services/toast/toast.service';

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
