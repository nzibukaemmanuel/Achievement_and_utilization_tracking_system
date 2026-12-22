import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { PiObjectiveScoresStore } from './pi-objective-scores.store';
import { PiService } from '@core/services/pi/pi.service';
import { ToastService } from '@core/services/toast/toast.service';

const makePi = (overrides: Partial<{ id: string; code: string; status: string }> = {}) => ({
  id: 'pi-1',
  code: 'PI-25.1',
  startDate: '2025-01-01',
  endDate: '2025-03-31',
  status: 'ONGOING',
  scoringFramework: null,
  ...overrides,
});

const makeObjective = (
  overrides: Partial<{
    id: string;
    objective: string;
    achievementScore: number;
    businessValueRank: number;
  }> = {},
) => ({
  id: 'obj-1',
  objective: 'Improve velocity',
  achievementScore: 80,
  businessValueRank: 5,
  ...overrides,
});

describe('PiObjectiveScoresStore', () => {
  let store: InstanceType<typeof PiObjectiveScoresStore>;
  let mockPiService: {
    getById: ReturnType<typeof vi.fn>;
    getProjectPiObjectives: ReturnType<typeof vi.fn>;
    deletePiObjectiveScore: ReturnType<typeof vi.fn>;
    submitProjectPiObjectiveScores: ReturnType<typeof vi.fn>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };
  let router: Router;

  beforeEach(() => {
    mockPiService = {
      getById: vi.fn().mockResolvedValue(makePi()),
      getProjectPiObjectives: vi.fn().mockResolvedValue([]),
      deletePiObjectiveScore: vi.fn().mockResolvedValue(undefined),
      submitProjectPiObjectiveScores: vi.fn().mockResolvedValue(undefined),
    };
    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        PiObjectiveScoresStore,
        provideRouter([]),
        { provide: PiService, useValue: mockPiService },
        { provide: ToastService, useValue: mockToast },
      ],
    });
    store = TestBed.inject(PiObjectiveScoresStore);
    router = TestBed.inject(Router);
  });

  afterEach(() => vi.clearAllMocks());

  // ── Initial state ─────────────────────────────────────────────────────────

  it('initialises piId as empty string', () => {
    expect(store.piId()).toBe('');
  });

  it('initialises projectId as null', () => {
    expect(store.projectId()).toBeNull();
  });

  it('initialises projectName as empty string', () => {
    expect(store.projectName()).toBe('');
  });

  it('initialises piCode as empty string', () => {
    expect(store.piCode()).toBe('');
  });

  it('initialises rows as empty array', () => {
    expect(store.rows()).toEqual([]);
  });

  it('initialises loading as false', () => {
    expect(store.loading()).toBe(false);
  });

  it('initialises saving as false', () => {
    expect(store.saving()).toBe(false);
  });

  it('initialises pendingDeleteRowId as null', () => {
    expect(store.pendingDeleteRowId()).toBeNull();
  });

  // ── isReadOnly / completed PI guards ──────────────────────────────────────

  describe('isReadOnly', () => {
    it('is false for a non-completed PI', async () => {
      await store.init('pi-1', null);
      await Promise.resolve();
      expect(store.isReadOnly()).toBe(false);
    });

    it('is true once the PI status resolves to COMPLETED', async () => {
      mockPiService.getById.mockResolvedValue(makePi({ status: 'COMPLETED' }));
      await store.init('pi-1', null);
      await Promise.resolve();
      expect(store.isReadOnly()).toBe(true);
    });

    it('blocks addRow for a completed PI', async () => {
      mockPiService.getById.mockResolvedValue(makePi({ status: 'COMPLETED' }));
      await store.init('pi-1', null);
      await Promise.resolve();
      const before = store.rows().length;
      store.addRow();
      expect(store.rows().length).toBe(before);
    });

    it('blocks requestDeleteRow for a completed PI', async () => {
      mockPiService.getById.mockResolvedValue(makePi({ status: 'COMPLETED' }));
      await store.init('pi-1', 'proj-1');
      await Promise.resolve();
      store.requestDeleteRow(store.rows()[0].id);
      expect(store.pendingDeleteRowId()).toBeNull();
    });

    it('blocks updateRow for a completed PI', async () => {
      mockPiService.getById.mockResolvedValue(makePi({ status: 'COMPLETED' }));
      await store.init('pi-1', null);
      await Promise.resolve();
      const rowId = store.rows()[0].id;
      store.updateRow(rowId, 'objectiveScore', '85');
      expect(store.rows()[0].objectiveScore).toBe('');
    });

    it('blocks save for a completed PI', async () => {
      mockPiService.getById.mockResolvedValue(makePi({ status: 'COMPLETED' }));
      await store.init('pi-1', 'proj-1');
      await Promise.resolve();
      await store.save();
      expect(mockPiService.submitProjectPiObjectiveScores).not.toHaveBeenCalled();
    });
  });

  // ── computed: breadcrumbItems ─────────────────────────────────────────────

  describe('breadcrumbItems', () => {
    it('uses piId in the breadcrumb when piCode is empty', () => {
      const items = store.breadcrumbItems();
      expect(items[1].label).toBe('');
    });

    it('uses piCode in the breadcrumb after init resolves piCode', async () => {
      await store.init('pi-1', null);
      await Promise.resolve();
      expect(store.breadcrumbItems()[1].label).toBe('PI-25.1');
    });

    it('breadcrumb has 3 items', async () => {
      await store.init('pi-1', null);
      expect(store.breadcrumbItems().length).toBe(3);
    });

    it('first breadcrumb links to /pi', () => {
      expect(store.breadcrumbItems()[0].routerLink).toBe('/pi');
    });

    it('second breadcrumb links to /pi/:piId', async () => {
      await store.init('pi-1', null);
      expect(store.breadcrumbItems()[1].routerLink).toBe('/pi/pi-1');
    });

    it('third breadcrumb has no routerLink', () => {
      expect('routerLink' in store.breadcrumbItems()[2]).toBe(false);
    });

    it('second breadcrumb defaults to the projects tab when no returnTab is given', async () => {
      await store.init('pi-1', null);
      expect(store.breadcrumbItems()[1].queryParams).toEqual({ tab: 'projects' });
    });

    it('second breadcrumb links back to the tab the user came from', async () => {
      await store.init('pi-1', null, 'overview');
      expect(store.breadcrumbItems()[1].queryParams).toEqual({ tab: 'overview' });
    });
  });

  // ── init / loadObjectives ─────────────────────────────────────────────────

  describe('init', () => {
    it('sets piId from the argument', async () => {
      await store.init('pi-1', null);
      expect(store.piId()).toBe('pi-1');
    });

    it('sets projectId from the argument', async () => {
      await store.init('pi-1', 'proj-1');
      expect(store.projectId()).toBe('proj-1');
    });

    it('sets one empty row when projectId is null', async () => {
      await store.init('pi-1', null);
      expect(store.rows().length).toBe(1);
      expect(store.rows()[0].objectiveScore).toBe('');
      expect(store.rows()[0].businessValue).toBe('');
    });

    it('maps fetched objectives to rows with pre-filled values', async () => {
      mockPiService.getProjectPiObjectives.mockResolvedValue([
        makeObjective({
          id: 'obj-1',
          objective: 'Improve velocity',
          achievementScore: 75,
          businessValueRank: 3,
        }),
      ]);
      await store.init('pi-1', 'proj-1');
      expect(store.rows().length).toBe(1);
      expect(store.rows()[0].existingId).toBe('obj-1');
      expect(store.rows()[0].objective).toBe('Improve velocity');
      expect(store.rows()[0].objectiveScore).toBe('75%');
      expect(store.rows()[0].businessValueRank).toBe('3');
    });

    it('provides one empty row when getProjectPiObjectives returns empty array', async () => {
      mockPiService.getProjectPiObjectives.mockResolvedValue([]);
      await store.init('pi-1', 'proj-1');
      expect(store.rows().length).toBe(1);
    });

    it('provides one empty row when getProjectPiObjectives throws', async () => {
      mockPiService.getProjectPiObjectives.mockRejectedValue(new Error('network error'));
      await store.init('pi-1', 'proj-1');
      expect(store.rows().length).toBe(1);
    });

    it('calls getById to resolve piCode', async () => {
      await store.init('pi-1', null);
      expect(mockPiService.getById).toHaveBeenCalledWith('pi-1');
    });

    it('sets projectName from the argument', async () => {
      await store.init('pi-1', 'proj-1', 'projects', 'Project Alpha');
      expect(store.projectName()).toBe('Project Alpha');
    });

    it('defaults projectName to empty string when not given', async () => {
      await store.init('pi-1', null);
      expect(store.projectName()).toBe('');
    });
  });

  // ── addRow ────────────────────────────────────────────────────────────────

  describe('addRow', () => {
    it('appends a new empty row', async () => {
      await store.init('pi-1', null);
      const before = store.rows().length;
      store.addRow();
      expect(store.rows().length).toBe(before + 1);
    });

    it('new row has empty objectiveScore and businessValue', async () => {
      await store.init('pi-1', null);
      store.addRow();
      const last = store.rows()[store.rows().length - 1];
      expect(last.objectiveScore).toBe('');
      expect(last.businessValue).toBe('');
    });

    it('each new row gets a unique id', async () => {
      await store.init('pi-1', null);
      store.addRow();
      const ids = store.rows().map((r) => r.id);
      const unique = new Set(ids);
      expect(unique.size).toBe(ids.length);
    });
  });

  // ── duplicateRow ──────────────────────────────────────────────────────────

  describe('duplicateRow', () => {
    const fillRow = (rowId: string): void => {
      store.updateRow(rowId, 'objective', 'Obj A');
      store.updateRow(rowId, 'description', 'desc');
      store.updateRow(rowId, 'businessValue', 'value 2');
      store.updateRow(rowId, 'businessValueRank', '4');
      store.updateRow(rowId, 'objectiveScore', '70');
    };

    it('inserts a copy of the row directly below it', async () => {
      await store.init('pi-1', null);
      store.addRow();
      const sourceId = store.rows()[0].id;
      fillRow(sourceId);
      store.duplicateRow(sourceId);
      const rows = store.rows();
      expect(rows.length).toBe(3);
      expect(rows[1]).toMatchObject({
        objective: 'Obj A',
        description: 'desc',
        businessValue: 'value 2',
        businessValueRank: '4',
        objectiveScore: '70%',
      });
    });

    it('gives the copy a new id, no existingId and makes it deletable', async () => {
      mockPiService.getProjectPiObjectives.mockResolvedValue([
        makeObjective({ id: 'obj-1', objective: 'Saved' }),
      ]);
      await store.init('pi-1', 'proj-1');
      const source = store.rows()[0];
      store.duplicateRow(source.id);
      const copy = store.rows()[1];
      expect(copy.id).not.toBe(source.id);
      expect(copy.existingId).toBeUndefined();
      expect(copy.isDefault).toBe(false);
    });

    it('edits to the copy do not change the source row', async () => {
      await store.init('pi-1', null);
      fillRow(store.rows()[0].id);
      store.duplicateRow(store.rows()[0].id);
      store.updateRow(store.rows()[1].id, 'objective', 'Changed');
      expect(store.rows()[0].objective).toBe('Obj A');
    });

    it('does nothing for an unknown row id', async () => {
      await store.init('pi-1', null);
      store.duplicateRow('missing');
      expect(store.rows().length).toBe(1);
    });

    it('is blocked for a completed PI', async () => {
      mockPiService.getById.mockResolvedValue(makePi({ status: 'COMPLETED' }));
      await store.init('pi-1', null);
      await Promise.resolve();
      store.duplicateRow(store.rows()[0].id);
      expect(store.rows().length).toBe(1);
    });
  });

  // ── requestDeleteRow / cancelDeleteRow ────────────────────────────────────

  describe('requestDeleteRow / cancelDeleteRow', () => {
    it('requestDeleteRow sets pendingDeleteRowId', async () => {
      await store.init('pi-1', null);
      store.addRow();
      const rowId = store.rows()[1].id;
      store.requestDeleteRow(rowId);
      expect(store.pendingDeleteRowId()).toBe(rowId);
    });

    it('cancelDeleteRow clears pendingDeleteRowId', async () => {
      await store.init('pi-1', null);
      store.addRow();
      const rowId = store.rows()[1].id;
      store.requestDeleteRow(rowId);
      store.cancelDeleteRow();
      expect(store.pendingDeleteRowId()).toBeNull();
    });
  });

  // ── confirmDeleteRow ──────────────────────────────────────────────────────

  describe('confirmDeleteRow', () => {
    it('does nothing when pendingDeleteRowId is null', async () => {
      await store.confirmDeleteRow();
      expect(mockPiService.deletePiObjectiveScore).not.toHaveBeenCalled();
    });

    it('removes the row from the list', async () => {
      await store.init('pi-1', null);
      store.addRow();
      const rowId = store.rows()[1].id;
      store.requestDeleteRow(rowId);
      await store.confirmDeleteRow();
      expect(store.rows().find((r) => r.id === rowId)).toBeUndefined();
    });

    it('clears pendingDeleteRowId after removal', async () => {
      await store.init('pi-1', null);
      store.addRow();
      const rowId = store.rows()[1].id;
      store.requestDeleteRow(rowId);
      await store.confirmDeleteRow();
      expect(store.pendingDeleteRowId()).toBeNull();
    });

    it('shows success toast after removal', async () => {
      await store.init('pi-1', null);
      store.addRow();
      const rowId = store.rows()[1].id;
      store.requestDeleteRow(rowId);
      await store.confirmDeleteRow();
      expect(mockToast.success).toHaveBeenCalledWith('Row deleted successfully.');
    });

    it('calls deletePiObjectiveScore when row has existingId', async () => {
      mockPiService.getProjectPiObjectives.mockResolvedValue([makeObjective({ id: 'obj-1' })]);
      await store.init('pi-1', 'proj-1');
      const rowId = store.rows()[0].id;
      store.requestDeleteRow(rowId);
      await store.confirmDeleteRow();
      expect(mockPiService.deletePiObjectiveScore).toHaveBeenCalledWith('obj-1');
    });

    it('keeps row when deletePiObjectiveScore fails', async () => {
      mockPiService.getProjectPiObjectives.mockResolvedValue([makeObjective({ id: 'obj-1' })]);
      mockPiService.deletePiObjectiveScore.mockRejectedValue(new Error('fail'));
      await store.init('pi-1', 'proj-1');
      const rowId = store.rows()[0].id;
      store.requestDeleteRow(rowId);
      await store.confirmDeleteRow();
      expect(store.rows()[0].existingId).toBe('obj-1');
      expect(store.pendingDeleteRowId()).toBeNull();
    });

    it('does not call deletePiObjectiveScore for a local-only row', async () => {
      await store.init('pi-1', null);
      const rowId = store.rows()[0].id;
      store.requestDeleteRow(rowId);
      await store.confirmDeleteRow();
      expect(mockPiService.deletePiObjectiveScore).not.toHaveBeenCalled();
    });
  });

  // ── default row protection ────────────────────────────────────────────────

  describe('default row protection', () => {
    it('placeholder row has isDefault true when no project is set', async () => {
      await store.init('pi-1', null);
      expect(store.rows()[0].isDefault).toBe(true);
    });

    it('placeholder row has isDefault true when backend returns no objectives', async () => {
      mockPiService.getProjectPiObjectives.mockResolvedValue([]);
      await store.init('pi-1', 'proj-1');
      expect(store.rows()[0].isDefault).toBe(true);
    });

    it('backend-loaded rows have isDefault false', async () => {
      mockPiService.getProjectPiObjectives.mockResolvedValue([makeObjective({ id: 'obj-1' })]);
      await store.init('pi-1', 'proj-1');
      expect(store.rows()[0].isDefault).toBe(false);
    });

    it('rows added via addRow have isDefault false', async () => {
      await store.init('pi-1', null);
      store.addRow();
      expect(store.rows()[1].isDefault).toBe(false);
    });

    it('requestDeleteRow does not set pendingDeleteRowId for the default row', async () => {
      await store.init('pi-1', null);
      store.requestDeleteRow(store.rows()[0].id);
      expect(store.pendingDeleteRowId()).toBeNull();
    });

    it('confirmDeleteRow does not remove the default row', async () => {
      await store.init('pi-1', null);
      store.requestDeleteRow(store.rows()[0].id);
      await store.confirmDeleteRow();
      expect(store.rows().length).toBe(1);
      expect(store.rows()[0].isDefault).toBe(true);
    });

    it('typing into the default row makes it deletable', async () => {
      await store.init('pi-1', null);
      const rowId = store.rows()[0].id;
      store.updateRow(rowId, 'objective', 'Deliver feature X');
      expect(store.rows()[0].isDefault).toBe(false);
    });

    it('default row stays protected while all fields remain empty', async () => {
      await store.init('pi-1', null);
      const rowId = store.rows()[0].id;
      store.updateRow(rowId, 'objective', '');
      expect(store.rows()[0].isDefault).toBe(true);
    });

    it('once made deletable the row stays deletable even if field is cleared', async () => {
      await store.init('pi-1', null);
      const rowId = store.rows()[0].id;
      store.updateRow(rowId, 'objective', 'hello');
      store.updateRow(rowId, 'objective', '');
      expect(store.rows()[0].isDefault).toBe(false);
    });

    it('restores a default row when the last backend row is deleted', async () => {
      mockPiService.getProjectPiObjectives.mockResolvedValue([makeObjective({ id: 'obj-1' })]);
      await store.init('pi-1', 'proj-1');
      store.requestDeleteRow(store.rows()[0].id);
      await store.confirmDeleteRow();
      expect(store.rows().length).toBe(1);
      expect(store.rows()[0].isDefault).toBe(true);
      expect(store.rows()[0].existingId).toBeUndefined();
    });
  });

  // ── updateRow ─────────────────────────────────────────────────────────────

  describe('updateRow', () => {
    let rowId: string;

    beforeEach(async () => {
      await store.init('pi-1', null);
      rowId = store.rows()[0].id;
    });

    it('sets businessValue directly', () => {
      store.updateRow(rowId, 'businessValue', '7');
      expect(store.rows()[0].businessValue).toBe('7');
    });

    it('normalises a plain number to a percentage string', () => {
      store.updateRow(rowId, 'objectiveScore', '85');
      expect(store.rows()[0].objectiveScore).toBe('85%');
    });

    it('strips and re-appends the % sign', () => {
      store.updateRow(rowId, 'objectiveScore', '90%');
      expect(store.rows()[0].objectiveScore).toBe('90%');
    });

    it('stores values above 100 without capping', () => {
      store.updateRow(rowId, 'objectiveScore', '150');
      expect(store.rows()[0].objectiveScore).toBe('150%');
    });

    it('strips non-digit characters from input', () => {
      store.updateRow(rowId, 'objectiveScore', '-5');
      expect(store.rows()[0].objectiveScore).toBe('5%');
    });

    it('keeps empty string as empty string', () => {
      store.updateRow(rowId, 'objectiveScore', '');
      expect(store.rows()[0].objectiveScore).toBe('');
    });

    it('returns empty string for non-numeric input', () => {
      store.updateRow(rowId, 'objectiveScore', 'abc');
      expect(store.rows()[0].objectiveScore).toBe('');
    });

    it('only updates the targeted row', async () => {
      store.addRow();
      const secondId = store.rows()[1].id;
      store.updateRow(rowId, 'objectiveScore', '50');
      expect(store.rows()[1].objectiveScore).toBe('');
      expect(secondId).not.toBe(rowId);
    });
  });

  // ── rowErrors ─────────────────────────────────────────────────────────────

  describe('rowErrors', () => {
    beforeEach(async () => {
      await store.init('pi-1', null);
    });

    it('returns no errors for empty fields', () => {
      expect(store.rowErrors()).toEqual({});
    });

    it('returns no errors for a valid objective score', () => {
      store.updateRow(store.rows()[0].id, 'objectiveScore', '85');
      expect(store.rowErrors()[store.rows()[0].id]?.objectiveScore).toBeUndefined();
    });

    it('returns error when objective score exceeds 100', () => {
      store.updateRow(store.rows()[0].id, 'objectiveScore', '150');
      expect(store.rowErrors()[store.rows()[0].id]?.objectiveScore).toBe(
        'Score must not exceed 100',
      );
    });

    it('allows an objective score of 0', () => {
      store.updateRow(store.rows()[0].id, 'objectiveScore', '0');
      expect(store.rowErrors()[store.rows()[0].id]?.objectiveScore).toBeUndefined();
    });

    it('returns error when a loaded objective score is below 0', async () => {
      mockPiService.getProjectPiObjectives.mockResolvedValue([
        makeObjective({ id: 'obj-1', achievementScore: -5 }),
      ]);
      await store.init('pi-1', 'proj-1');
      expect(store.rowErrors()[store.rows()[0].id]?.objectiveScore).toBe(
        'Score must not be less than 0',
      );
    });

    it('returns no errors for a valid business value', () => {
      store.updateRow(store.rows()[0].id, 'businessValueRank', '5');
      expect(store.rowErrors()[store.rows()[0].id]?.businessValueRank).toBeUndefined();
    });

    it('returns error when business value exceeds 10', () => {
      store.updateRow(store.rows()[0].id, 'businessValueRank', '11');
      expect(store.rowErrors()[store.rows()[0].id]?.businessValueRank).toBe(
        'Business value rank must not exceed 10',
      );
    });

    it('returns error when business value is 0', () => {
      store.updateRow(store.rows()[0].id, 'businessValueRank', '0');
      expect(store.rowErrors()[store.rows()[0].id]?.businessValueRank).toBe(
        'Business value rank must be greater than 0',
      );
    });

    it('can have errors on both fields simultaneously', () => {
      const id = store.rows()[0].id;
      store.updateRow(id, 'objectiveScore', '150');
      store.updateRow(id, 'businessValueRank', '0');
      expect(store.rowErrors()[id]?.objectiveScore).toBeDefined();
      expect(store.rowErrors()[id]?.businessValueRank).toBeDefined();
    });

    it('clears the error once the value is corrected', () => {
      const id = store.rows()[0].id;
      store.updateRow(id, 'objectiveScore', '150');
      expect(store.rowErrors()[id]?.objectiveScore).toBeDefined();
      store.updateRow(id, 'objectiveScore', '85');
      expect(store.rowErrors()[id]?.objectiveScore).toBeUndefined();
    });
  });

  // ── hasErrors ─────────────────────────────────────────────────────────────

  describe('hasErrors', () => {
    beforeEach(async () => {
      await store.init('pi-1', null);
    });

    it('is false when all fields are empty', () => {
      expect(store.hasErrors()).toBe(false);
    });

    it('is false when all fields are valid', () => {
      const id = store.rows()[0].id;
      store.updateRow(id, 'objectiveScore', '85');
      store.updateRow(id, 'businessValue', '5');
      expect(store.hasErrors()).toBe(false);
    });

    it('is true when objective score exceeds 100', () => {
      store.updateRow(store.rows()[0].id, 'objectiveScore', '150');
      expect(store.hasErrors()).toBe(true);
    });

    it('is true when business value exceeds 10', () => {
      store.updateRow(store.rows()[0].id, 'businessValueRank', '11');
      expect(store.hasErrors()).toBe(true);
    });

    it('returns false once all violations are corrected', () => {
      const id = store.rows()[0].id;
      store.updateRow(id, 'objectiveScore', '150');
      expect(store.hasErrors()).toBe(true);
      store.updateRow(id, 'objectiveScore', '85');
      expect(store.hasErrors()).toBe(false);
    });
  });

  // ── save ──────────────────────────────────────────────────────────────────

  describe('save', () => {
    beforeEach(() => {
      vi.spyOn(router, 'navigate').mockResolvedValue(true);
    });
    it('shows error toast and returns early when projectId is null', async () => {
      await store.init('pi-1', null);
      await store.save();
      expect(mockToast.error).toHaveBeenCalledWith('No project selected.');
      expect(mockPiService.submitProjectPiObjectiveScores).not.toHaveBeenCalled();
    });

    it('calls submitProjectPiObjectiveScores with correct arguments', async () => {
      await store.init('pi-1', 'proj-1');
      await store.save();
      expect(mockPiService.submitProjectPiObjectiveScores).toHaveBeenCalledWith(
        'proj-1',
        'pi-1',
        expect.any(Array),
      );
    });

    it('maps row data to objectives correctly', async () => {
      await store.init('pi-1', 'proj-1');
      const rowId = store.rows()[0].id;
      store.updateRow(rowId, 'objective', 'Deliver feature X');
      store.updateRow(rowId, 'objectiveScore', '80');
      store.updateRow(rowId, 'businessValueRank', '5');
      await store.save();
      const objectives = mockPiService.submitProjectPiObjectiveScores.mock.calls[0][2] as {
        achievementScore: number;
        businessValueRank: number;
      }[];
      expect(objectives[0].achievementScore).toBe(80);
      expect(objectives[0].businessValueRank).toBe(5);
    });

    it('shows success toast on success', async () => {
      await store.init('pi-1', 'proj-1');
      await store.save();
      expect(mockToast.success).toHaveBeenCalledWith('Objective scores saved successfully.');
    });

    it('navigates to /pi/:piId with projects tab on success', async () => {
      const navigateSpy = vi.spyOn(router, 'navigate');
      await store.init('pi-1', 'proj-1');
      await store.save();
      expect(navigateSpy).toHaveBeenCalledWith(['/pi', 'pi-1'], {
        queryParams: { tab: 'projects' },
      });
    });

    it('sets saving to false after success', async () => {
      await store.init('pi-1', 'proj-1');
      await store.save();
      expect(store.saving()).toBe(false);
    });

    it('sets saving to false after failure', async () => {
      mockPiService.submitProjectPiObjectiveScores.mockRejectedValue(new Error('fail'));
      await store.init('pi-1', 'proj-1');
      await store.save();
      expect(store.saving()).toBe(false);
    });

    it('treats NaN objectiveScore as 0', async () => {
      await store.init('pi-1', 'proj-1');
      const rowId = store.rows()[0].id;
      store.updateRow(rowId, 'objectiveScore', 'abc');
      await store.save();
      const objectives = mockPiService.submitProjectPiObjectiveScores.mock.calls[0][2] as {
        achievementScore: number;
      }[];
      expect(objectives[0].achievementScore).toBe(0);
    });

    it('treats NaN businessValueRank as 0', async () => {
      await store.init('pi-1', 'proj-1');
      const rowId = store.rows()[0].id;
      store.updateRow(rowId, 'businessValueRank', 'xyz');
      await store.save();
      const objectives = mockPiService.submitProjectPiObjectiveScores.mock.calls[0][2] as {
        businessValueRank: number;
      }[];
      expect(objectives[0].businessValueRank).toBe(0);
    });
  });
});
