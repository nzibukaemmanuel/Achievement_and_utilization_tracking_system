import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RoleManagementStore } from './role-management.store';
import { UserRoleService } from '@core/services/user/user-role.service';
import { ToastService } from '@core/services/toast/toast.service';
import { UserRole } from '@core/enums/user-role.enum';
import type { RoleAssignment } from '@core/types/role-management.types';

const makeUser = (overrides: Partial<RoleAssignment> = {}): RoleAssignment => ({
  id: '1',
  userName: 'Alice Smith',
  userEmail: 'alice@test.com',
  userInitials: 'AS',
  role: UserRole.Admin,
  assignedAt: '15 Jan 2025',
  assignedBy: 'Bob Jones',
  ...overrides,
});

describe('RoleManagementStore', () => {
  let store: InstanceType<typeof RoleManagementStore>;
  let mockService: {
    users: ReturnType<typeof signal<RoleAssignment[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    tableRows: ReturnType<typeof signal<RoleAssignment[]>>;
    tableLoading: ReturnType<typeof signal<boolean>>;
    tableMeta: ReturnType<
      typeof signal<{ totalElements: number; totalPages: number; currentPage: number }>
    >;
    currentPage: ReturnType<typeof signal<number>>;
    pageSize: ReturnType<typeof signal<number>>;
    totalPages: ReturnType<typeof signal<number>>;
    pageRangeEnd: ReturnType<typeof signal<number>>;
    pageNumbers: ReturnType<typeof signal<(number | '...')[]>>;
    load: ReturnType<typeof vi.fn>;
    loadIfNeeded: ReturnType<typeof vi.fn>;
    loadTablePage: ReturnType<typeof vi.fn>;
    addUser: ReturnType<typeof vi.fn>;
    updateRole: ReturnType<typeof vi.fn>;
    removeRole: ReturnType<typeof vi.fn>;
    goToPage: ReturnType<typeof vi.fn>;
    nextPage: ReturnType<typeof vi.fn>;
    prevPage: ReturnType<typeof vi.fn>;
    setPageSize: ReturnType<typeof vi.fn>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockService = {
      users: signal<RoleAssignment[]>([]),
      loading: signal(false),
      tableRows: signal<RoleAssignment[]>([]),
      tableLoading: signal(false),
      tableMeta: signal({ totalElements: 0, totalPages: 1, currentPage: 0 }),
      currentPage: signal(1),
      pageSize: signal(10),
      totalPages: signal(1),
      pageRangeEnd: signal(0),
      pageNumbers: signal([1]),
      load: vi.fn().mockResolvedValue(undefined),
      loadIfNeeded: vi.fn().mockResolvedValue(undefined),
      loadTablePage: vi.fn().mockResolvedValue(undefined),
      addUser: vi.fn().mockResolvedValue(undefined),
      updateRole: vi.fn().mockResolvedValue(undefined),
      removeRole: vi.fn().mockResolvedValue(undefined),
      goToPage: vi.fn(),
      nextPage: vi.fn(),
      prevPage: vi.fn(),
      setPageSize: vi.fn(),
    };
    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        RoleManagementStore,
        { provide: UserRoleService, useValue: mockService },
        { provide: ToastService, useValue: mockToast },
      ],
    });
    store = TestBed.inject(RoleManagementStore);
  });

  afterEach(() => vi.clearAllMocks());

  it('initialises with an empty users list', () => {
    expect(store.users()).toEqual([]);
  });

  it('initialises loading as false', () => {
    expect(store.loading()).toBe(false);
  });

  it('calls loadIfNeeded on the service on init', () => {
    expect(mockService.loadIfNeeded).toHaveBeenCalledTimes(1);
  });

  describe('load', () => {
    it('delegates to service.load()', async () => {
      await store.load();
      expect(mockService.load).toHaveBeenCalledTimes(1);
    });

    it('reflects users once the service signal is populated', async () => {
      mockService.users.set([makeUser()]);
      await store.load();
      expect(store.users()).toHaveLength(1);
      expect(store.users()[0].userName).toBe('Alice Smith');
    });

    it('shows error toast on failure', async () => {
      mockService.load.mockRejectedValue(new Error('network error'));
      await store.load();
      expect(mockToast.error).toHaveBeenCalledWith('Failed to load users.');
    });

    it('does not crash when service.load throws', async () => {
      mockService.load.mockRejectedValue(new Error('network error'));
      await expect(store.load()).resolves.not.toThrow();
    });
  });

  describe('addUser', () => {
    it('calls service.addUser with email and role', async () => {
      await store.addUser('newuser@test.com', UserRole.Finance);
      expect(mockService.addUser).toHaveBeenCalledWith('newuser@test.com', UserRole.Finance);
    });

    it('shows success toast on successful creation', async () => {
      await store.addUser('new@test.com', UserRole.Finance);
      expect(mockToast.success).toHaveBeenCalledWith('User created successfully.');
    });

    it('shows error toast when addUser fails', async () => {
      mockService.addUser.mockRejectedValue(new Error('already exists'));
      await store.addUser('dup@test.com', UserRole.Finance);
      expect(mockToast.error).toHaveBeenCalledWith('Failed to create user.');
    });

    it('does not crash when addUser throws', async () => {
      mockService.addUser.mockRejectedValue(new Error('network error'));
      await expect(store.addUser('x@test.com', UserRole.Finance)).resolves.not.toThrow();
    });
  });

  describe('updateRole', () => {
    it('delegates to service.updateRole and shows success toast', async () => {
      await store.updateRole('1', UserRole.Finance);
      expect(mockService.updateRole).toHaveBeenCalledWith('1', UserRole.Finance);
      expect(mockToast.success).toHaveBeenCalledWith('Role updated successfully.');
    });

    it('reflects the update once the service signal changes', async () => {
      mockService.users.set([makeUser()]);
      mockService.updateRole.mockImplementation(async (id: string, role: UserRole) => {
        mockService.users.update((list) => list.map((u) => (u.id === id ? { ...u, role } : u)));
      });
      await store.updateRole('1', UserRole.Finance);
      expect(store.users()[0].role).toBe(UserRole.Finance);
    });

    it('shows error toast on failure', async () => {
      mockService.updateRole.mockRejectedValue(new Error('fail'));
      await store.updateRole('1', UserRole.Finance);
      expect(mockToast.error).toHaveBeenCalledWith('Failed to update role.');
    });

    it('does not crash when updateRole throws', async () => {
      mockService.updateRole.mockRejectedValue(new Error('network error'));
      await expect(store.updateRole('1', UserRole.Finance)).resolves.not.toThrow();
    });
  });

  describe('removeRole', () => {
    it('delegates to service.removeRole and shows success toast', async () => {
      await store.removeRole('1');
      expect(mockService.removeRole).toHaveBeenCalledWith('1');
      expect(mockToast.success).toHaveBeenCalledWith('Role removed successfully.');
    });

    it('shows error toast on failure', async () => {
      mockService.removeRole.mockRejectedValue(new Error('fail'));
      await store.removeRole('1');
      expect(mockToast.error).toHaveBeenCalledWith('Failed to remove role.');
    });

    it('does not crash when removeRole throws', async () => {
      mockService.removeRole.mockRejectedValue(new Error('network error'));
      await expect(store.removeRole('1')).resolves.not.toThrow();
    });
  });
});
