import { TestBed } from '@angular/core/testing';
import { RoleManagementStore } from './role-management.store';
import { UserRoleService } from '@core/services/user/user-role.service';
import { ToastService } from '@core/services/toast/toast.service';
import { UserRole } from '@core/enums/user-role.enum';
import type { GqlUser } from '@core/types/user.types';

const makeGqlUser = (overrides: Partial<GqlUser> = {}): GqlUser => ({
  id: '1',
  fullName: 'Alice Smith',
  email: 'alice@test.com',
  role: UserRole.Admin,
  roleAssignedAt: '2025-01-15T10:00:00Z',
  roleAssignedBy: { id: 'b1', fullName: 'Bob Jones' },
  isActive: true,
  ...overrides,
});

describe('RoleManagementStore', () => {
  let store: InstanceType<typeof RoleManagementStore>;
  let mockService: {
    getUsers: ReturnType<typeof vi.fn>;
    updateUserRole: ReturnType<typeof vi.fn>;
    removeUserRole: ReturnType<typeof vi.fn>;
    createUser: ReturnType<typeof vi.fn>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockService = {
      getUsers: vi.fn().mockResolvedValue([]),
      updateUserRole: vi.fn().mockResolvedValue(makeGqlUser()),
      removeUserRole: vi.fn().mockResolvedValue(makeGqlUser()),
      createUser: vi.fn().mockResolvedValue(undefined),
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

  // ── initial state ─────────────────────────────────────────────────────────

  it('initialises with an empty users list', () => {
    expect(store.users()).toEqual([]);
  });

  it('initialises loading as false', () => {
    expect(store.loading()).toBe(false);
  });

  // ── load ──────────────────────────────────────────────────────────────────

  describe('load', () => {
    it('populates users from the service', async () => {
      mockService.getUsers.mockResolvedValue([makeGqlUser()]);
      await store.load();
      expect(store.users().length).toBe(1);
      expect(store.users()[0].userName).toBe('Alice Smith');
      expect(store.users()[0].userEmail).toBe('alice@test.com');
      expect(store.users()[0].role).toBe('ADMIN');
    });

    it('sets loading to false after successful load', async () => {
      mockService.getUsers.mockResolvedValue([makeGqlUser()]);
      await store.load();
      expect(store.loading()).toBe(false);
    });

    it('sets loading to false after failed load', async () => {
      mockService.getUsers.mockRejectedValue(new Error('network error'));
      await store.load();
      expect(store.loading()).toBe(false);
    });

    it('derives initials from first and last name', async () => {
      mockService.getUsers.mockResolvedValue([makeGqlUser({ fullName: 'Alice Smith' })]);
      await store.load();
      expect(store.users()[0].userInitials).toBe('AS');
    });

    it('derives initials from single-word name', async () => {
      mockService.getUsers.mockResolvedValue([makeGqlUser({ fullName: 'Alice' })]);
      await store.load();
      expect(store.users()[0].userInitials).toBe('AL');
    });

    it('falls back to email prefix when fullName is empty string', async () => {
      mockService.getUsers.mockResolvedValue([
        makeGqlUser({ fullName: '', email: 'kofi@test.com' }),
      ]);
      await store.load();
      expect(store.users()[0].userName).toBe('kofi');
    });

    it('defaults role to STAFFING_TEAM when role is null', async () => {
      mockService.getUsers.mockResolvedValue([makeGqlUser({ role: null })]);
      await store.load();
      expect(store.users()[0].role).toBe('STAFFING_TEAM');
    });

    it('formats assignedAt date when present', async () => {
      mockService.getUsers.mockResolvedValue([
        makeGqlUser({ roleAssignedAt: '2025-06-15T00:00:00Z' }),
      ]);
      await store.load();
      expect(store.users()[0].assignedAt).toBeTruthy();
      expect(typeof store.users()[0].assignedAt).toBe('string');
    });

    it('sets assignedAt to em-dash when null', async () => {
      mockService.getUsers.mockResolvedValue([makeGqlUser({ roleAssignedAt: null })]);
      await store.load();
      expect(store.users()[0].assignedAt).toBe('—');
    });

    it('sets assignedBy to role assigner name', async () => {
      mockService.getUsers.mockResolvedValue([makeGqlUser()]);
      await store.load();
      expect(store.users()[0].assignedBy).toBe('Bob Jones');
    });

    it('sets assignedBy to System when roleAssignedBy is null', async () => {
      mockService.getUsers.mockResolvedValue([makeGqlUser({ roleAssignedBy: null })]);
      await store.load();
      expect(store.users()[0].assignedBy).toBe('System');
    });

    it('shows error toast on failure', async () => {
      mockService.getUsers.mockRejectedValue(new Error('network error'));
      await store.load();
      expect(mockToast.error).toHaveBeenCalledWith('Failed to load users.');
    });

    it('does not crash when getUsers throws', async () => {
      mockService.getUsers.mockRejectedValue(new Error('network error'));
      await expect(store.load()).resolves.not.toThrow();
    });
  });

  // ── addUser ───────────────────────────────────────────────────────────────

  describe('addUser', () => {
    it('calls service.createUser with email and role', async () => {
      mockService.getUsers.mockResolvedValue([makeGqlUser()]);
      await store.addUser('newuser@test.com', UserRole.Finance);
      expect(mockService.createUser).toHaveBeenCalledWith('newuser@test.com', UserRole.Finance);
    });

    it('reloads users after successful creation', async () => {
      const newUser = makeGqlUser({ id: '2', fullName: 'New User', email: 'new@test.com' });
      mockService.getUsers.mockResolvedValue([newUser]);
      await store.addUser('new@test.com', UserRole.Finance);
      expect(store.users().length).toBe(1);
      expect(store.users()[0].userEmail).toBe('new@test.com');
    });

    it('shows success toast on successful creation', async () => {
      mockService.getUsers.mockResolvedValue([]);
      await store.addUser('new@test.com', UserRole.Finance);
      expect(mockToast.success).toHaveBeenCalledWith('User created successfully.');
    });

    it('shows error toast when createUser fails', async () => {
      mockService.createUser.mockRejectedValue(new Error('already exists'));
      await store.addUser('dup@test.com', UserRole.Finance);
      expect(mockToast.error).toHaveBeenCalledWith('Failed to create user.');
    });

    it('does not crash when createUser throws', async () => {
      mockService.createUser.mockRejectedValue(new Error('network error'));
      await expect(store.addUser('x@test.com', UserRole.Finance)).resolves.not.toThrow();
    });
  });

  // ── updateRole ────────────────────────────────────────────────────────────

  describe('updateRole', () => {
    it('updates the user in the list', async () => {
      mockService.getUsers.mockResolvedValue([makeGqlUser()]);
      await store.load();

      const updated = makeGqlUser({ role: UserRole.Finance });
      mockService.updateUserRole.mockResolvedValue(updated);
      await store.updateRole('1', UserRole.Finance);

      expect(store.users()[0].role).toBe(UserRole.Finance);
      expect(mockToast.success).toHaveBeenCalledWith('Role updated successfully.');
    });

    it('does not modify other users when updating one', async () => {
      mockService.getUsers.mockResolvedValue([
        makeGqlUser({ id: '1' }),
        makeGqlUser({ id: '2', email: 'bob@test.com', role: UserRole.DeliveryCoach }),
      ]);
      await store.load();

      const updated = makeGqlUser({ id: '1', role: UserRole.Finance });
      mockService.updateUserRole.mockResolvedValue(updated);
      await store.updateRole('1', UserRole.Finance);

      expect(store.users().find((u) => u.id === '2')?.role).toBe('DELIVERY_COACH');
    });

    it('shows error toast on failure', async () => {
      mockService.getUsers.mockResolvedValue([makeGqlUser()]);
      await store.load();
      mockService.updateUserRole.mockRejectedValue(new Error('fail'));
      await store.updateRole('1', UserRole.Finance);
      expect(mockToast.error).toHaveBeenCalledWith('Failed to update role.');
    });

    it('does not crash when updateUserRole throws', async () => {
      mockService.updateUserRole.mockRejectedValue(new Error('network error'));
      await expect(store.updateRole('1', UserRole.Finance)).resolves.not.toThrow();
    });
  });

  // ── removeRole ────────────────────────────────────────────────────────────

  describe('removeRole', () => {
    it('updates the user after role removal', async () => {
      mockService.getUsers.mockResolvedValue([makeGqlUser({ role: UserRole.Admin })]);
      await store.load();

      const removed = makeGqlUser({ role: null });
      mockService.removeUserRole.mockResolvedValue(removed);
      await store.removeRole('1');

      expect(store.users()[0].role).toBe('STAFFING_TEAM');
      expect(mockToast.success).toHaveBeenCalledWith('Role removed successfully.');
    });

    it('shows error toast on failure', async () => {
      mockService.getUsers.mockResolvedValue([makeGqlUser()]);
      await store.load();
      mockService.removeUserRole.mockRejectedValue(new Error('fail'));
      await store.removeRole('1');
      expect(mockToast.error).toHaveBeenCalledWith('Failed to remove role.');
    });

    it('does not crash when removeUserRole throws', async () => {
      mockService.removeUserRole.mockRejectedValue(new Error('network error'));
      await expect(store.removeRole('1')).resolves.not.toThrow();
    });
  });
});
