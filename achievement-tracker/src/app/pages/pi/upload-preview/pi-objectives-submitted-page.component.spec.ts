import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { PiObjectivesSubmittedPageComponent } from './pi-objectives-submitted-page.component';
import { UploadPreviewStateService } from '@core/services/upload-preview-state.service';
import type { TextColumn } from '@core/types/table.types';

describe('PiObjectivesSubmittedPageComponent', () => {
  let fixture: ComponentFixture<PiObjectivesSubmittedPageComponent>;
  let component: PiObjectivesSubmittedPageComponent;
  let state: UploadPreviewStateService;
  let router: Router;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [PiObjectivesSubmittedPageComponent],
      providers: [provideRouter([])],
    });
    fixture = TestBed.createComponent(PiObjectivesSubmittedPageComponent);
    component = fixture.componentInstance;
    state = TestBed.inject(UploadPreviewStateService);
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('tableRows()', () => {
    it('maps submitted rows and assigns sequential ids', () => {
      state.setSubmitted({
        piId: 'pi-1',
        piCode: 'PI-25.1',
        columns: ['Objective'],
        rows: [{ Objective: 'Goal A' }, { Objective: 'Goal B' }],
      });
      const rows = component['tableRows']();
      expect(rows).toEqual([
        { Objective: 'Goal A', id: '0' },
        { Objective: 'Goal B', id: '1' },
      ]);
    });

    it('returns empty array when no submitted rows', () => {
      expect(component['tableRows']()).toEqual([]);
    });
  });

  describe('tableColumns()', () => {
    it('maps submitted columns to TableColumn definitions', () => {
      state.setSubmitted({
        piId: 'pi-1',
        piCode: 'PI-25.1',
        columns: ['Objective', 'Business Value'],
        rows: [],
      });
      const cols = component['tableColumns']();
      expect(cols).toHaveLength(2);
      expect(cols[0].header).toBe('Objective');
      expect(cols[1].header).toBe('Business Value');
    });

    it('sets splitHeader true for multi-word columns', () => {
      state.setSubmitted({
        piId: 'pi-1',
        piCode: 'PI-25.1',
        columns: ['Objective', 'Business Value'],
        rows: [],
      });
      const cols = component['tableColumns']();
      expect(cols[0].splitHeader).toBe(false);
      expect(cols[1].splitHeader).toBe(true);
    });

    it('cell accessor returns row value or fallback dash', () => {
      state.setSubmitted({
        piId: 'pi-1',
        piCode: 'PI-25.1',
        columns: ['Objective'],
        rows: [],
      });
      const [col] = component['tableColumns']();
      expect(
        (col as TextColumn<Record<string, string> & { id: string }>).cell({
          Objective: 'Sprint Goal',
          id: '0',
        }),
      ).toBe('Sprint Goal');
      expect((col as TextColumn<Record<string, string> & { id: string }>).cell({ id: '0' })).toBe(
        '—',
      );
    });
  });

  describe('reUpload()', () => {
    it('navigates to pi detail with openUpload=pi-objectives', async () => {
      state.setSubmitted({
        piId: 'pi-2',
        piCode: 'PI-25.2',
        columns: [],
        rows: [],
      });
      const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
      component['reUpload']();
      expect(navigateSpy).toHaveBeenCalledWith(['/pi', 'pi-2'], {
        queryParams: { openUpload: 'pi-objectives' },
      });
    });
  });
});
