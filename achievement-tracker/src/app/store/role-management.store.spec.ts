import { TestBed } from '@angular/core/testing';
import { RoleManagementStore } from './role-management.store';
import { UserRoleService } from '@core/services/user/user-role.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { GqlUser } from '@core/types/user.types';

const makeGqlUser = (overrides: Partial<GqlUser> = {}): GqlUser => ({
  id: '1',
  fullName: 'Alice Smith',
  email: 'alice@test.com',
  role: 'ADMIN',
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
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockService = {
      getUsers: vi.fn().mockResolvedValue([]),
      updateUserRole: vi.fn().mockResolvedValue(makeGqlUser()),
      removeUserRole: vi.fn().mockResolvedValue(makeGqlUser()),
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

  describe('load', () => {
    it('populates users from the service', async () => {
      mockService.getUsers.mockResolvedValue([makeGqlUser()]);
      await store.load();
      expect(store.users().length).toBe(1);
      expect(store.users()[0].userName).toBe('Alice Smith');
      expect(store.users()[0].userEmail).toBe('alice@test.com');
      expect(store.users()[0].role).toBe('ADMIN');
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

    it('defaults role to EMPLOYEE when role is null', async () => {
      mockService.getUsers.mockResolvedValue([makeGqlUser({ role: null })]);
      await store.load();
      expect(store.users()[0].role).toBe('EMPLOYEE');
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

    it('sets assignedBy to em-dash when roleAssignedBy is null', async () => {
      mockService.getUsers.mockResolvedValue([makeGqlUser({ roleAssignedBy: null })]);
      await store.load();
      expect(store.users()[0].assignedBy).toBe('—');
    });

    it('shows error toast on failure', async () => {
      mockService.getUsers.mockRejectedValue(new Error('network error'));
      await store.load();
      expect(mockToast.error).toHaveBeenCalledWith('Failed to load users.');
    });
  });

  describe('updateRole', () => {
    it('updates the user in the list', async () => {
      mockService.getUsers.mockResolvedValue([makeGqlUser()]);
      await store.load();

      const updated = makeGqlUser({ role: 'HR' });
      mockService.updateUserRole.mockResolvedValue(updated);
      await store.updateRole('1', 'HR');

      expect(store.users()[0].role).toBe('HR');
      expect(mockToast.success).toHaveBeenCalledWith('Role updated successfully.');
    });

    it('shows error toast on failure', async () => {
      mockService.getUsers.mockResolvedValue([makeGqlUser()]);
      await store.load();
      mockService.updateUserRole.mockRejectedValue(new Error('fail'));
      await store.updateRole('1', 'HR');
      expect(mockToast.error).toHaveBeenCalledWith('Failed to update role.');
    });
  });

  describe('removeRole', () => {
    it('updates the user after role removal', async () => {
      mockService.getUsers.mockResolvedValue([makeGqlUser({ role: 'ADMIN' })]);
      await store.load();

      const removed = makeGqlUser({ role: 'EMPLOYEE' });
      mockService.removeUserRole.mockResolvedValue(removed);
      await store.removeRole('1');

      expect(store.users()[0].role).toBe('EMPLOYEE');
      expect(mockToast.success).toHaveBeenCalledWith('Role removed successfully.');
    });

    it('shows error toast on failure', async () => {
      mockService.getUsers.mockResolvedValue([makeGqlUser()]);
      await store.load();
      mockService.removeUserRole.mockRejectedValue(new Error('fail'));
      await store.removeRole('1');
      expect(mockToast.error).toHaveBeenCalledWith('Failed to remove role.');
    });
  });
});
