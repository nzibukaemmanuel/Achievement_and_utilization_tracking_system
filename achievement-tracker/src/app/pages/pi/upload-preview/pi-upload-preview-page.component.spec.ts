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
});
