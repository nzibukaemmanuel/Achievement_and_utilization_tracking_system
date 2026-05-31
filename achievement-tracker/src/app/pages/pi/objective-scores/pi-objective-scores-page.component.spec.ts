import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { provideRouter } from '@angular/router';
import { PiObjectiveScoresPageComponent } from './pi-objective-scores-page.component';
import { ToastService } from '@core/services/toast/toast.service';
import { PiService } from '@core/services/pi/pi.service';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';

const mockRoute = {
  snapshot: {
    paramMap: { get: (key: string) => (key === 'id' ? 'pi-123' : null) },
    queryParamMap: { get: (key: string) => (key === 'projectId' ? 'proj-456' : null) },
  },
};

describe('PiObjectiveScoresPageComponent', () => {
  let mockPiService: { submitProjectPiObjectiveScores: ReturnType<typeof vi.fn> };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };
  const mockApollo = {
    query: vi.fn().mockReturnValue(of({ data: null })),
    mutate: vi.fn().mockReturnValue(of({ data: null })),
  };

  beforeEach(() => {
    mockPiService = {
      submitProjectPiObjectiveScores: vi.fn().mockResolvedValue(undefined),
    };
    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      imports: [PiObjectiveScoresPageComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: mockRoute },
        { provide: PiService, useValue: mockPiService },
        { provide: ToastService, useValue: mockToast },
        { provide: Apollo, useValue: mockApollo },
      ],
    });
  });

  afterEach(() => vi.clearAllMocks());

  const create = () => {
    const fixture = TestBed.createComponent(PiObjectiveScoresPageComponent);
    fixture.detectChanges();
    return fixture;
  };

  it('renders without error', () => {
    expect(() => create()).not.toThrow();
  });

  it('initialises with a single empty row', () => {
    const fixture = create();
    expect(fixture.componentInstance['rows']().length).toBe(1);
  });

  it('addRow appends a new row', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['addRow']();
    expect(comp['rows']().length).toBe(2);
  });

  it('addRow generates unique ids', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['addRow']();
    comp['addRow']();
    const ids = comp['rows']().map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('removeRow removes the row with the matching id', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['addRow']();
    const firstId = comp['rows']()[0].id;
    comp['removeRow'](firstId);
    expect(comp['rows']().some((r) => r.id === firstId)).toBe(false);
  });

  it('requestDeleteRow sets pendingDeleteRowId', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const rowId = comp['rows']()[0].id;
    comp['requestDeleteRow'](rowId);
    expect(comp['pendingDeleteRowId']()).toBe(rowId);
  });

  it('cancelDeleteRow clears pendingDeleteRowId', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['pendingDeleteRowId'].set('row-1');
    comp['cancelDeleteRow']();
    expect(comp['pendingDeleteRowId']()).toBeNull();
  });

  it('confirmDeleteRow removes the pending row and shows a success toast', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const rowId = comp['rows']()[0].id;
    comp['requestDeleteRow'](rowId);
    comp['confirmDeleteRow']();
    expect(comp['rows']().some((r) => r.id === rowId)).toBe(false);
    expect(mockToast.success).toHaveBeenCalledWith('Row deleted successfully');
    expect(comp['pendingDeleteRowId']()).toBeNull();
  });

  it('confirmDeleteRow does nothing when no pending row', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['confirmDeleteRow']();
    expect(comp['rows']().length).toBe(1);
  });

  it('updateRow updates the objectiveScore field with normalised percent', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const rowId = comp['rows']()[0].id;
    comp['updateRow'](rowId, 'objectiveScore', '85');
    expect(comp['rows']()[0].objectiveScore).toBe('85%');
  });

  it('updateRow updates the businessValue field as-is', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const rowId = comp['rows']()[0].id;
    comp['updateRow'](rowId, 'businessValue', '10');
    expect(comp['rows']()[0].businessValue).toBe('10');
  });

  it('save calls piService.submitProjectPiObjectiveScores and navigates', async () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const rowId = comp['rows']()[0].id;
    comp['updateRow'](rowId, 'objectiveScore', '80');
    comp['updateRow'](rowId, 'businessValue', '5');

    await comp['save']();

    expect(mockPiService.submitProjectPiObjectiveScores).toHaveBeenCalledWith(
      'proj-456',
      'pi-123',
      expect.any(Array),
    );
    expect(mockToast.success).toHaveBeenCalledWith('Objective scores saved successfully.');
  });

  it('save shows error toast when no projectId', async () => {
    TestBed.resetTestingModule();
    const noProjectRoute = {
      snapshot: {
        paramMap: { get: () => 'pi-123' },
        queryParamMap: { get: () => null },
      },
    };
    TestBed.configureTestingModule({
      imports: [PiObjectiveScoresPageComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: noProjectRoute },
        { provide: PiService, useValue: mockPiService },
        { provide: ToastService, useValue: mockToast },
        { provide: Apollo, useValue: mockApollo },
      ],
    });
    const fixture = TestBed.createComponent(PiObjectiveScoresPageComponent);
    fixture.detectChanges();
    await fixture.componentInstance['save']();
    expect(mockToast.error).toHaveBeenCalledWith('No project selected.');
  });

  it('save shows error toast on service failure', async () => {
    mockPiService.submitProjectPiObjectiveScores.mockRejectedValue(new Error('fail'));
    const fixture = create();
    const comp = fixture.componentInstance;
    await comp['save']();
    expect(mockToast.error).toHaveBeenCalledWith('Failed to save objective scores.');
  });

  it('onScoreInput calls updateRow', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const rowId = comp['rows']()[0].id;
    const event = { target: { value: '70' } } as unknown as Event;
    comp['onScoreInput'](rowId, 'objectiveScore', event);
    expect(comp['rows']()[0].objectiveScore).toBe('70%');
  });
});
