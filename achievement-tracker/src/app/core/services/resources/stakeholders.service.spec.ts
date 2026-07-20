import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { StakeholdersService } from './stakeholders.service';
import { ToastService } from '@core/services/toast/toast.service';

const makeRaw = (overrides: Record<string, unknown> = {}) => ({
  id: 's-1',
  name: 'Jane Client',
  email: 'jane@client.com',
  title: 'Product Owner',
  projects: [],
  ...overrides,
});

const makeQueryResult = (content: unknown[] = []) => of({ data: { stakeholders: { content } } });

describe('StakeholdersService', () => {
  let svc: StakeholdersService;
  let mockApollo: { query: ReturnType<typeof vi.fn>; mutate: ReturnType<typeof vi.fn> };
  let mockToast: { error: ReturnType<typeof vi.fn>; success: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockApollo = {
      query: vi.fn().mockReturnValue(makeQueryResult()),
      mutate: vi.fn().mockReturnValue(of({ data: {} })),
    };
    mockToast = { error: vi.fn(), success: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        StakeholdersService,
        { provide: Apollo, useValue: mockApollo },
        { provide: ToastService, useValue: mockToast },
      ],
    });
    svc = TestBed.inject(StakeholdersService);
  });

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  // ── initial state ───────────────────────────────────────────────────────────

  it('starts with no stakeholders', () => {
    expect(svc.stakeholders()).toHaveLength(0);
  });

  it('starts not loading', () => {
    expect(svc.loading()).toBe(false);
  });

  it('starts with no open menu, modal closed, no editing stakeholder', () => {
    expect(svc.openMenuId()).toBeNull();
    expect(svc.showModal()).toBe(false);
    expect(svc.editingStakeholder()).toBeNull();
  });

  // ── load() ──────────────────────────────────────────────────────────────────

  describe('load()', () => {
    it('populates stakeholders from the query result', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw()]));
      await svc.load();
      expect(svc.stakeholders()).toHaveLength(1);
      expect(svc.stakeholders()[0].name).toBe('Jane Client');
    });

    it('sets loading to false after success', async () => {
      await svc.load();
      expect(svc.loading()).toBe(false);
    });

    it('sets loading to false after failure', async () => {
      mockApollo.query.mockImplementation(() => {
        throw new Error('err');
      });
      await svc.load();
      expect(svc.loading()).toBe(false);
    });

    it('does nothing when data is null', async () => {
      mockApollo.query.mockReturnValue(of({ data: null }));
      await svc.load();
      expect(svc.stakeholders()).toHaveLength(0);
    });
  });

  // ── create() ────────────────────────────────────────────────────────────────

  describe('create()', () => {
    it('adds the created stakeholder and returns true', async () => {
      mockApollo.mutate.mockReturnValue(of({ data: { createStakeholder: makeRaw() } }));
      const result = await svc.create('Jane Client', 'jane@client.com', 'Product Owner');
      expect(result).toBe(true);
      expect(svc.stakeholders()).toHaveLength(1);
      expect(mockToast.success).toHaveBeenCalledWith('Stakeholder added successfully');
    });

    it('returns false when mutation returns null data', async () => {
      mockApollo.mutate.mockReturnValue(of({ data: { createStakeholder: null } }));
      const result = await svc.create('Jane Client', 'jane@client.com');
      expect(result).toBe(false);
      expect(svc.stakeholders()).toHaveLength(0);
    });

    it('returns false on error', async () => {
      mockApollo.mutate.mockImplementation(() => {
        throw new Error('boom');
      });
      const result = await svc.create('Jane Client', 'jane@client.com');
      expect(result).toBe(false);
    });
  });

  // ── update() ────────────────────────────────────────────────────────────────

  describe('update()', () => {
    it('replaces the matching stakeholder and returns true', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw()]));
      await svc.load();
      mockApollo.mutate.mockReturnValue(
        of({ data: { updateStakeholder: makeRaw({ name: 'Jane Updated' }) } }),
      );
      const result = await svc.update('s-1', 'Jane Updated', 'jane@client.com', 'Product Owner');
      expect(result).toBe(true);
      expect(svc.stakeholders()[0].name).toBe('Jane Updated');
    });

    it('returns false when mutation returns null data', async () => {
      mockApollo.mutate.mockReturnValue(of({ data: { updateStakeholder: null } }));
      const result = await svc.update('s-1', 'Jane', 'jane@client.com');
      expect(result).toBe(false);
    });
  });

  // ── delete() ────────────────────────────────────────────────────────────────

  describe('delete()', () => {
    it('removes the stakeholder from the list', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw()]));
      await svc.load();
      mockApollo.mutate.mockReturnValue(of({ data: { deleteStakeholder: { message: 'ok' } } }));
      await svc.delete('s-1');
      expect(svc.stakeholders()).toHaveLength(0);
      expect(mockToast.success).toHaveBeenCalledWith('Stakeholder deleted successfully');
    });
  });

  // ── mapStakeholder() (via load) ─────────────────────────────────────────────

  describe('mapStakeholder()', () => {
    it('maps the raw projects array to a flat projectIds list', async () => {
      mockApollo.query.mockReturnValue(
        makeQueryResult([makeRaw({ projects: [{ id: 'p-1' }, { id: 'p-2' }] })]),
      );
      await svc.load();
      expect(svc.stakeholders()[0].projectIds).toEqual(['p-1', 'p-2']);
    });

    it('maps no projects to an empty projectIds list', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw({ projects: [] })]));
      await svc.load();
      expect(svc.stakeholders()[0].projectIds).toEqual([]);
    });
  });

  // ── attachToProjects() ───────────────────────────────────────────────────────

  describe('attachToProjects()', () => {
    it('updates the matching stakeholder with the returned projectIds', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw({ projects: [] })]));
      await svc.load();
      mockApollo.mutate.mockReturnValue(
        of({
          data: { attachStakeholderToProjects: makeRaw({ projects: [{ id: 'p-1' }] }) },
        }),
      );
      const result = await svc.attachToProjects('s-1', ['p-1']);
      expect(result).toBe(true);
      expect(svc.stakeholders()[0].projectIds).toEqual(['p-1']);
    });

    it('returns false when the mutation returns null data', async () => {
      mockApollo.mutate.mockReturnValue(of({ data: { attachStakeholderToProjects: null } }));
      const result = await svc.attachToProjects('s-1', ['p-1']);
      expect(result).toBe(false);
    });

    it('returns false on error', async () => {
      mockApollo.mutate.mockImplementation(() => {
        throw new Error('boom');
      });
      const result = await svc.attachToProjects('s-1', ['p-1']);
      expect(result).toBe(false);
    });
  });

  // ── detachFromProjects() ─────────────────────────────────────────────────────

  describe('detachFromProjects()', () => {
    it('updates the matching stakeholder with the returned projectIds', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw({ projects: [{ id: 'p-1' }] })]));
      await svc.load();
      mockApollo.mutate.mockReturnValue(
        of({ data: { detachStakeholderFromProjects: makeRaw({ projects: [] }) } }),
      );
      const result = await svc.detachFromProjects('s-1', ['p-1']);
      expect(result).toBe(true);
      expect(svc.stakeholders()[0].projectIds).toEqual([]);
    });

    it('returns false when the mutation returns null data', async () => {
      mockApollo.mutate.mockReturnValue(of({ data: { detachStakeholderFromProjects: null } }));
      const result = await svc.detachFromProjects('s-1', ['p-1']);
      expect(result).toBe(false);
    });
  });

  // ── onSearch() / filteredStakeholders ───────────────────────────────────────

  describe('onSearch()', () => {
    it('filters by name or email, case-insensitively', async () => {
      mockApollo.query.mockReturnValue(
        makeQueryResult([
          makeRaw({ id: 's-1', name: 'Alpha', email: 'alpha@client.com' }),
          makeRaw({ id: 's-2', name: 'Beta', email: 'beta@client.com' }),
        ]),
      );
      await svc.load();
      svc.onSearch('ALPHA');
      expect(svc.filteredStakeholders()).toHaveLength(1);
      expect(svc.filteredStakeholders()[0].name).toBe('Alpha');
    });

    it('resets pagination to page 1', async () => {
      svc.pagination.goTo(2);
      svc.onSearch('anything');
      expect(svc.pagination.currentPage()).toBe(1);
    });
  });

  // ── emailValidator ──────────────────────────────────────────────────────────

  describe('emailValidator', () => {
    it('rejects an email already used by another stakeholder', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw({ email: 'taken@client.com' })]));
      await svc.load();
      expect(svc.emailValidator()('taken@client.com')).not.toBeNull();
    });

    it('excludes the stakeholder currently being edited', async () => {
      mockApollo.query.mockReturnValue(
        makeQueryResult([makeRaw({ id: 's-1', email: 'jane@client.com' })]),
      );
      await svc.load();
      svc.openEditModal(svc.stakeholders()[0]);
      expect(svc.emailValidator()('jane@client.com')).toBeNull();
    });
  });

  // ── modal state ─────────────────────────────────────────────────────────────

  describe('openAddModal() / openEditModal() / closeModal()', () => {
    it('openAddModal opens the modal with no editing stakeholder', () => {
      svc.openEditModal(makeRaw() as never);
      svc.openAddModal();
      expect(svc.showModal()).toBe(true);
      expect(svc.editingStakeholder()).toBeNull();
    });

    it('openEditModal sets the editing stakeholder', () => {
      const stakeholder = makeRaw() as never;
      svc.openEditModal(stakeholder);
      expect(svc.showModal()).toBe(true);
      expect(svc.editingStakeholder()).toBe(stakeholder);
    });

    it('closeModal resets modal state', () => {
      svc.openEditModal(makeRaw() as never);
      svc.closeModal();
      expect(svc.showModal()).toBe(false);
      expect(svc.editingStakeholder()).toBeNull();
    });
  });

  describe('save()', () => {
    it('calls create when not editing', async () => {
      mockApollo.mutate.mockReturnValue(of({ data: { createStakeholder: makeRaw() } }));
      await svc.save('Jane Client', 'jane@client.com');
      expect(svc.showModal()).toBe(false);
    });

    it('calls update when editing and keeps modal open on failure', async () => {
      svc.openEditModal(makeRaw() as never);
      mockApollo.mutate.mockReturnValue(of({ data: { updateStakeholder: null } }));
      await svc.save('Jane Client', 'jane@client.com');
      expect(svc.showModal()).toBe(true);
    });
  });

  // ── delete confirm flow ─────────────────────────────────────────────────────

  describe('openDeleteConfirm() / cancelDelete() / confirmDelete()', () => {
    it('confirmDelete calls delete with the pending id and clears it', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw()]));
      await svc.load();
      svc.openDeleteConfirm('s-1');
      mockApollo.mutate.mockReturnValue(of({ data: { deleteStakeholder: { message: 'ok' } } }));
      await svc.confirmDelete();
      expect(svc.pendingDeleteId()).toBeNull();
      expect(svc.stakeholders()).toHaveLength(0);
    });

    it('cancelDelete clears the pending id without deleting', () => {
      svc.openDeleteConfirm('s-1');
      svc.cancelDelete();
      expect(svc.pendingDeleteId()).toBeNull();
      expect(mockApollo.mutate).not.toHaveBeenCalled();
    });
  });

  // ── toggleMenu() / closeMenu() ───────────────────────────────────────────────

  describe('toggleMenu() / closeMenu()', () => {
    it('opens and closes by id', () => {
      svc.toggleMenu('s-1');
      expect(svc.openMenuId()).toBe('s-1');
      svc.toggleMenu('s-1');
      expect(svc.openMenuId()).toBeNull();
    });

    it('closeMenu clears the open menu', () => {
      svc.toggleMenu('s-1');
      svc.closeMenu();
      expect(svc.openMenuId()).toBeNull();
    });
  });
});
