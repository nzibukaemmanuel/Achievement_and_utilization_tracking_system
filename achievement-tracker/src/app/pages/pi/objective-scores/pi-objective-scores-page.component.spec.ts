import { TestBed } from '@angular/core/testing';
import { PiObjectiveScoresPageComponent } from './pi-objective-scores-page.component';
import { ToastService } from '@core/services/toast/toast.service';
import { PiService } from '@core/services/pi/pi.service';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';

const mockRoute = {
  snapshot: {
    paramMap: { get: (key: string) => (key === 'id' ? 'pi-123' : null) },
    queryParamMap: {
      get: (key: string) =>
        key === 'projectId' ? 'proj-456' : key === 'projectName' ? 'Project Alpha' : null,
    },
  },
};

describe('PiObjectiveScoresPageComponent', () => {
  let mockPiService: {
    getById: ReturnType<typeof vi.fn>;
    getProjectPiObjectives: ReturnType<typeof vi.fn>;
    deletePiObjectiveScore: ReturnType<typeof vi.fn>;
    submitProjectPiObjectiveScores: ReturnType<typeof vi.fn>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };
  const mockApollo = {
    query: vi.fn().mockReturnValue(of({ data: null })),
    mutate: vi.fn().mockReturnValue(of({ data: null })),
  };

  beforeEach(() => {
    mockPiService = {
      getById: vi.fn().mockResolvedValue({ id: 'pi-123', code: 'PI-25.1' }),
      getProjectPiObjectives: vi.fn().mockResolvedValue([]),
      deletePiObjectiveScore: vi.fn().mockResolvedValue(undefined),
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

  const create = async () => {
    const fixture = TestBed.createComponent(PiObjectiveScoresPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  };

  const getStore = (comp: PiObjectiveScoresPageComponent) => comp['store'];

  it('renders without error', async () => {
    await expect(create()).resolves.not.toThrow();
  });

  it('initialises with a single empty row', async () => {
    const fixture = await create();
    expect(getStore(fixture.componentInstance).rows().length).toBe(1);
  });

  it('reads projectName from the route query params', async () => {
    const fixture = await create();
    expect(getStore(fixture.componentInstance).projectName()).toBe('Project Alpha');
  });

  it('renders description and business value fields as multiline textareas', async () => {
    const fixture = await create();
    const textareas = fixture.nativeElement.querySelectorAll('textarea');
    expect(textareas.length).toBe(2);
  });

  it('addRow appends a new row', async () => {
    const fixture = await create();
    const store = getStore(fixture.componentInstance);
    store.addRow();
    expect(store.rows().length).toBe(2);
  });

  it('addRow generates unique ids', async () => {
    const fixture = await create();
    const store = getStore(fixture.componentInstance);
    store.addRow();
    store.addRow();
    const ids = store.rows().map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('requestDeleteRow sets pendingDeleteRowId', async () => {
    const fixture = await create();
    const store = getStore(fixture.componentInstance);
    store.addRow();
    const rowId = store.rows()[1].id;
    store.requestDeleteRow(rowId);
    expect(store.pendingDeleteRowId()).toBe(rowId);
  });

  it('cancelDeleteRow clears pendingDeleteRowId', async () => {
    const fixture = await create();
    const store = getStore(fixture.componentInstance);
    store.addRow();
    const rowId = store.rows()[1].id;
    store.requestDeleteRow(rowId);
    store.cancelDeleteRow();
    expect(store.pendingDeleteRowId()).toBeNull();
  });

  it('confirmDeleteRow removes the pending row and shows a success toast', async () => {
    const fixture = await create();
    const store = getStore(fixture.componentInstance);
    store.addRow();
    const rowId = store.rows()[1].id;
    store.requestDeleteRow(rowId);
    await store.confirmDeleteRow();
    expect(store.rows().some((r) => r.id === rowId)).toBe(false);
    expect(mockToast.success).toHaveBeenCalledWith('Row deleted successfully.');
    expect(store.pendingDeleteRowId()).toBeNull();
  });

  it('confirmDeleteRow does not delete the default row', async () => {
    const fixture = await create();
    const store = getStore(fixture.componentInstance);
    store.requestDeleteRow(store.rows()[0].id);
    await store.confirmDeleteRow();
    expect(store.rows().length).toBe(1);
    expect(store.rows()[0].isDefault).toBe(true);
  });

  it('restores a default row when the last row is deleted', async () => {
    mockPiService.getProjectPiObjectives.mockResolvedValue([
      { id: 'obj-1', achievementScore: 80, businessValue: 5, objective: 'Test' },
    ]);
    TestBed.resetTestingModule();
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
    const fixture = await create();
    const store = getStore(fixture.componentInstance);
    store.requestDeleteRow(store.rows()[0].id);
    await store.confirmDeleteRow();
    expect(store.rows().length).toBe(1);
    expect(store.rows()[0].isDefault).toBe(true);
    expect(store.rows()[0].existingId).toBeUndefined();
  });

  it('confirmDeleteRow does nothing when no pending row', async () => {
    const fixture = await create();
    const store = getStore(fixture.componentInstance);
    await store.confirmDeleteRow();
    expect(store.rows().length).toBe(1);
  });

  it('allRowsFilled is false when rows are empty', async () => {
    const fixture = await create();
    expect(getStore(fixture.componentInstance).allRowsFilled()).toBe(false);
  });

  it('allRowsFilled is false when only some fields are filled', async () => {
    const fixture = await create();
    const store = getStore(fixture.componentInstance);
    const rowId = store.rows()[0].id;
    store.updateRow(rowId, 'objective', 'Test objective');
    store.updateRow(rowId, 'objectiveScore', '80');
    expect(store.allRowsFilled()).toBe(false);
  });

  it('allRowsFilled is true when all 3 fields are filled on every row', async () => {
    const fixture = await create();
    const store = getStore(fixture.componentInstance);
    const rowId = store.rows()[0].id;
    store.updateRow(rowId, 'objective', 'Test objective');
    store.updateRow(rowId, 'objectiveScore', '80');
    store.updateRow(rowId, 'businessValueRank', '5');
    expect(store.allRowsFilled()).toBe(true);
  });

  it('allRowsFilled is false when a second row is added but not filled', async () => {
    const fixture = await create();
    const store = getStore(fixture.componentInstance);
    const rowId = store.rows()[0].id;
    store.updateRow(rowId, 'objective', 'Test objective');
    store.updateRow(rowId, 'objectiveScore', '80');
    store.updateRow(rowId, 'businessValue', '5');
    store.addRow();
    expect(store.allRowsFilled()).toBe(false);
  });

  it('updateRow updates the objectiveScore field with normalised percent', async () => {
    const fixture = await create();
    const store = getStore(fixture.componentInstance);
    const rowId = store.rows()[0].id;
    store.updateRow(rowId, 'objectiveScore', '85');
    expect(store.rows()[0].objectiveScore).toBe('85%');
  });

  it('updateRow updates the businessValue field as-is', async () => {
    const fixture = await create();
    const store = getStore(fixture.componentInstance);
    const rowId = store.rows()[0].id;
    store.updateRow(rowId, 'businessValue', '10');
    expect(store.rows()[0].businessValue).toBe('10');
  });

  it('save calls piService.submitProjectPiObjectiveScores and navigates', async () => {
    const fixture = await create();
    const store = getStore(fixture.componentInstance);
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const rowId = store.rows()[0].id;
    store.updateRow(rowId, 'objectiveScore', '80');
    store.updateRow(rowId, 'businessValue', '5');

    await store.save();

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
    await fixture.whenStable();
    await getStore(fixture.componentInstance).save();
    expect(mockToast.error).toHaveBeenCalledWith('No project selected.');
  });

  describe('completed PI read-only view', () => {
    beforeEach(() => {
      mockPiService.getById.mockResolvedValue({
        id: 'pi-123',
        code: 'PI-25.1',
        status: 'COMPLETED',
      });
    });

    it('marks the store read-only once the PI status resolves', async () => {
      const fixture = await create();
      expect(getStore(fixture.componentInstance).isReadOnly()).toBe(true);
    });

    it('hides the Save button', async () => {
      const fixture = await create();
      const buttons = Array.from(
        fixture.nativeElement.querySelectorAll('auts-button'),
      ) as HTMLElement[];
      expect(buttons.some((b) => b.textContent?.trim() === 'Save')).toBe(false);
    });

    it('hides the Add rows button', async () => {
      const fixture = await create();
      const buttons = Array.from(
        fixture.nativeElement.querySelectorAll('auts-button'),
      ) as HTMLElement[];
      expect(buttons.some((b) => b.textContent?.trim() === 'Add rows')).toBe(false);
    });

    it('renders row values as plain text instead of inputs', async () => {
      const fixture = await create();
      const inputs = fixture.nativeElement.querySelectorAll('input');
      expect(inputs.length).toBe(0);
    });

    it('renders no textareas, and preserves line breaks in description/business value', async () => {
      mockPiService.getProjectPiObjectives.mockResolvedValue([
        {
          id: 'obj-1',
          objective: 'Test',
          achievementScore: 80,
          businessValueRank: 5,
          description: 'Line 1\nLine 2',
          businessValue: 'Value A\nValue B',
        },
      ]);
      const fixture = await create();
      expect(fixture.nativeElement.querySelectorAll('textarea').length).toBe(0);
      const preLineSpans = Array.from(
        fixture.nativeElement.querySelectorAll('span.whitespace-pre-line'),
      ) as HTMLElement[];
      expect(preLineSpans.some((s) => s.textContent?.trim() === 'Line 1\nLine 2')).toBe(true);
      expect(preLineSpans.some((s) => s.textContent?.trim() === 'Value A\nValue B')).toBe(true);
    });

    it('hides the Actions column', async () => {
      const fixture = await create();
      const headerCells = Array.from(
        fixture.nativeElement.querySelectorAll('.grid.bg-brandDarkBlue-50 > div'),
      ) as HTMLElement[];
      expect(headerCells.some((cell) => cell.textContent?.trim() === 'Actions')).toBe(false);
    });

    it('blocks addRow via the store guard even if called directly', async () => {
      const fixture = await create();
      const store = getStore(fixture.componentInstance);
      const before = store.rows().length;
      store.addRow();
      expect(store.rows().length).toBe(before);
    });
  });

  it('onScoreInput calls updateRow via the component method', async () => {
    const fixture = await create();
    const comp = fixture.componentInstance;
    const store = getStore(comp);
    const rowId = store.rows()[0].id;
    const event = { target: { value: '70' } } as unknown as Event;
    comp['onScoreInput'](rowId, 'objectiveScore', event);
    expect(store.rows()[0].objectiveScore).toBe('70%');
  });
});
