import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { UserRole } from '@core/enums/user-role.enum';
import { UserRoleService } from './user-role.service';

describe('UserRoleService', () => {
  let service: UserRoleService;
  let mockApollo: { query: ReturnType<typeof vi.fn>; mutate: ReturnType<typeof vi.fn> };

  const setup = (queryResult?: unknown, mutateResult?: unknown) => {
    mockApollo = {
      query: vi.fn().mockReturnValue(of(queryResult ?? { data: { users: { content: [] } } })),
      mutate: vi.fn().mockReturnValue(of(mutateResult ?? { data: null })),
    };
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [UserRoleService, { provide: Apollo, useValue: mockApollo }],
    });
    service = TestBed.inject(UserRoleService);
  };

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  describe('getUsers', () => {
    it('returns empty array when content is empty', async () => {
      setup({ data: { users: { content: [] } } });
      const result = await service.getUsers();
      expect(result).toEqual([]);
    });

    it('returns users from response content', async () => {
      const user = {
        id: '1',
        fullName: 'Alice Smith',
        email: 'alice@test.com',
        role: 'ADMIN',
        roleAssignedAt: null,
        roleAssignedBy: null,
        isActive: true,
      };
      setup({ data: { users: { content: [user] } } });
      const result = await service.getUsers();
      expect(result).toEqual([user]);
    });

    it('returns empty array when data is null', async () => {
      setup({ data: null });
      const result = await service.getUsers();
      expect(result).toEqual([]);
    });

    it('calls apollo.query once', async () => {
      setup();
      await service.getUsers();
      expect(mockApollo.query).toHaveBeenCalledTimes(1);
    });
  });

  describe('updateUserRole', () => {
    it('returns the updated user on success', async () => {
      const updated = {
        id: '1',
        fullName: 'Alice',
        email: 'a@t.com',
        role: UserRole.Finance,
        roleAssignedAt: null,
        roleAssignedBy: null,
      };
      setup(undefined, { data: { updateUserRole: updated } });
      const result = await service.updateUserRole('1', UserRole.Finance);
      expect(result).toEqual(updated);
    });

    it('throws when updateUserRole data is null', async () => {
      setup(undefined, { data: { updateUserRole: null } });
      await expect(service.updateUserRole('1', UserRole.Finance)).rejects.toThrow(
        'Failed to update user role.',
      );
    });

    it('calls apollo.mutate with correct id and role', async () => {
      const updated = {
        id: '2',
        fullName: 'Bob',
        email: 'b@t.com',
        role: UserRole.Finance,
        roleAssignedAt: null,
        roleAssignedBy: null,
      };
      setup(undefined, { data: { updateUserRole: updated } });
      await service.updateUserRole('2', UserRole.Finance);
      const vars = mockApollo.mutate.mock.calls[0]?.[0]?.variables;
      expect(vars).toMatchObject({ id: '2', role: UserRole.Finance });
    });
  });

  describe('removeUserRole', () => {
    it('returns the updated user on success', async () => {
      const updated = {
        id: '1',
        fullName: 'Alice',
        email: 'a@t.com',
        role: 'EMPLOYEE',
        roleAssignedAt: null,
      };
      setup(undefined, { data: { removeUserRole: updated } });
      const result = await service.removeUserRole('1');
      expect(result).toEqual(updated);
    });

    it('throws when removeUserRole data is null', async () => {
      setup(undefined, { data: { removeUserRole: null } });
      await expect(service.removeUserRole('1')).rejects.toThrow('Failed to remove user role.');
    });

    it('calls apollo.mutate with the correct id', async () => {
      const updated = {
        id: '3',
        fullName: 'Carol',
        email: 'c@t.com',
        role: 'EMPLOYEE',
        roleAssignedAt: null,
      };
      setup(undefined, { data: { removeUserRole: updated } });
      await service.removeUserRole('3');
      const vars = mockApollo.mutate.mock.calls[0]?.[0]?.variables;
      expect(vars).toMatchObject({ id: '3' });
    });
  });
});
