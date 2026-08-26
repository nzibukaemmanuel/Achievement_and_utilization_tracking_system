import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { StakeholdersService } from './stakeholders.service';
import { ToastService } from '@core/services/toast/toast.service';

const makeRaw = (overrides: Record<string, unknown> = {}) => ({
  id: 's-1',
  name: 'Jane Client',
  email: 'jane@client.com',
  projects: [],
  ...overrides,
});

const makeQueryResult = (content: unknown[] = []) =>
  of({
    data: {
      stakeholders: { content, meta: { totalElements: content.length, totalPages: 1 } },
    },
  });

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

  it('starts with no stakeholders', () => {
    expect(svc.stakeholders()).toHaveLength(0);
  });

  it('starts not loading', () => {
    expect(svc.loading()).toBe(false);
  });

  it('starts with no open menu and modal closed', () => {
    expect(svc.openMenuId()).toBeNull();
    expect(svc.showModal()).toBe(false);
  });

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

  describe('create()', () => {
    it('adds the created stakeholder and returns true', async () => {
      mockApollo.mutate.mockReturnValue(of({ data: { createStakeholder: makeRaw() } }));
      const result = await svc.create('jane.client@amalitech.com');
      expect(result).toBe(true);
      expect(svc.stakeholders()).toHaveLength(1);
      expect(mockToast.success).toHaveBeenCalledWith('Stakeholder added successfully');
    });

    it('returns false when mutation returns null data', async () => {
      mockApollo.mutate.mockReturnValue(of({ data: { createStakeholder: null } }));
      const result = await svc.create('jane.client@amalitech.com');
      expect(result).toBe(false);
      expect(svc.stakeholders()).toHaveLength(0);
    });

    it('returns false on error', async () => {
      mockApollo.mutate.mockImplementation(() => {
        throw new Error('boom');
      });
      const result = await svc.create('jane.client@amalitech.com');
      expect(result).toBe(false);
    });
  });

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

  describe('onSearch()', () => {
    it('sends the search term to the server and populates tableRows', async () => {
      mockApollo.query.mockReturnValue(
        makeQueryResult([makeRaw({ id: 's-1', name: 'Alpha', email: 'alpha@client.com' })]),
      );
      svc.onSearch('Alpha');
      await Promise.resolve();
      expect(mockApollo.query).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: { input: expect.objectContaining({ name: 'Alpha' }) },
        }),
      );
      expect(svc.tableRows()).toHaveLength(1);
    });

    it('resets pagination to page 1', () => {
      svc.goToPage(2);
      svc.onSearch('anything');
      expect(svc.currentPage()).toBe(1);
    });
  });

  describe('loadTablePage()', () => {
    it('populates tableRows and tableMeta from the query result', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw()]));
      await svc.loadTablePage();
      expect(svc.tableRows()).toHaveLength(1);
      expect(svc.tableMeta().totalElements).toBe(1);
    });

    it('sets tableLoading to false after success', async () => {
      await svc.loadTablePage();
      expect(svc.tableLoading()).toBe(false);
    });
  });

  describe('emailValidator', () => {
    it('rejects an email already used by another stakeholder', async () => {
      mockApollo.query.mockReturnValue(makeQueryResult([makeRaw({ email: 'taken@client.com' })]));
      await svc.load();
      expect(svc.emailValidator()('taken@client.com')).not.toBeNull();
    });
  });

  describe('openAddModal() / closeModal()', () => {
    it('openAddModal opens the modal', () => {
      svc.openAddModal();
      expect(svc.showModal()).toBe(true);
    });

    it('closeModal resets modal state', () => {
      svc.openAddModal();
      svc.closeModal();
      expect(svc.showModal()).toBe(false);
    });
  });

  describe('save()', () => {
    it('creates the stakeholder and closes the modal on success', async () => {
      mockApollo.mutate.mockReturnValue(of({ data: { createStakeholder: makeRaw() } }));
      await svc.save('jane.client@amalitech.com');
      expect(svc.showModal()).toBe(false);
    });

    it('keeps the modal open on failure', async () => {
      svc.openAddModal();
      mockApollo.mutate.mockReturnValue(of({ data: { createStakeholder: null } }));
      await svc.save('jane.client@amalitech.com');
      expect(svc.showModal()).toBe(true);
    });
  });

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
