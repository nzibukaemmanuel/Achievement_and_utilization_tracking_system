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

  describe('load', () => {
    it('leaves users empty when content is empty', async () => {
      setup({ data: { users: { content: [] } } });
      await service.load();
      expect(service.users()).toEqual([]);
    });

    it('maps users from response content into RoleAssignment shape', async () => {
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
      await service.load();
      expect(service.users()).toEqual([
        {
          id: '1',
          userName: 'Alice Smith',
          userEmail: 'alice@test.com',
          userInitials: 'AS',
          role: 'ADMIN',
          assignedAt: '—',
          assignedBy: 'System',
        },
      ]);
    });

    it('leaves users empty when data is null', async () => {
      setup({ data: null });
      await service.load();
      expect(service.users()).toEqual([]);
    });

    it('calls apollo.query once', async () => {
      setup();
      await service.load();
      expect(mockApollo.query).toHaveBeenCalledTimes(1);
    });

    it('derives initials from first and last name', async () => {
      setup({
        data: { users: { content: [{ id: '1', fullName: 'Alice Smith', email: 'a@t.com' }] } },
      });
      await service.load();
      expect(service.users()[0].userInitials).toBe('AS');
    });

    it('derives initials from a single-word name', async () => {
      setup({ data: { users: { content: [{ id: '1', fullName: 'Alice', email: 'a@t.com' }] } } });
      await service.load();
      expect(service.users()[0].userInitials).toBe('AL');
    });

    it('falls back to the email prefix when fullName is empty', async () => {
      setup({
        data: { users: { content: [{ id: '1', fullName: '', email: 'kofi@test.com' }] } },
      });
      await service.load();
      expect(service.users()[0].userName).toBe('kofi');
    });

    it('defaults role to STAFFING_TEAM when role is null', async () => {
      setup({
        data: {
          users: { content: [{ id: '1', fullName: 'Alice', email: 'a@t.com', role: null }] },
        },
      });
      await service.load();
      expect(service.users()[0].role).toBe('STAFFING_TEAM');
    });

    it('formats assignedAt date when present', async () => {
      setup({
        data: {
          users: {
            content: [
              {
                id: '1',
                fullName: 'Alice',
                email: 'a@t.com',
                roleAssignedAt: '2025-06-15T00:00:00Z',
              },
            ],
          },
        },
      });
      await service.load();
      expect(service.users()[0].assignedAt).toBeTruthy();
      expect(service.users()[0].assignedAt).not.toBe('—');
    });

    it('sets assignedAt to an em-dash when roleAssignedAt is null', async () => {
      setup({
        data: {
          users: {
            content: [{ id: '1', fullName: 'Alice', email: 'a@t.com', roleAssignedAt: null }],
          },
        },
      });
      await service.load();
      expect(service.users()[0].assignedAt).toBe('—');
    });

    it('sets assignedBy to the role assigner name', async () => {
      setup({
        data: {
          users: {
            content: [
              {
                id: '1',
                fullName: 'Alice',
                email: 'a@t.com',
                roleAssignedBy: { id: 'b1', fullName: 'Bob Jones' },
              },
            ],
          },
        },
      });
      await service.load();
      expect(service.users()[0].assignedBy).toBe('Bob Jones');
    });

    it('sets assignedBy to System when roleAssignedBy is null', async () => {
      setup({
        data: {
          users: {
            content: [{ id: '1', fullName: 'Alice', email: 'a@t.com', roleAssignedBy: null }],
          },
        },
      });
      await service.load();
      expect(service.users()[0].assignedBy).toBe('System');
    });
  });

  describe('updateRole', () => {
    it('replaces the user with the updated one on success', async () => {
      setup(
        { data: { users: { content: [{ id: '1', fullName: 'Alice', email: 'a@t.com' }] } } },
        {
          data: {
            updateUserRole: {
              id: '1',
              fullName: 'Alice',
              email: 'a@t.com',
              role: UserRole.Finance,
            },
          },
        },
      );
      await service.load();
      await service.updateRole('1', UserRole.Finance);
      expect(service.users()[0].role).toBe(UserRole.Finance);
    });

    it('throws when updateUserRole data is null', async () => {
      setup(undefined, { data: { updateUserRole: null } });
      await expect(service.updateRole('1', UserRole.Finance)).rejects.toThrow(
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
      await service.updateRole('2', UserRole.Finance);
      const vars = mockApollo.mutate.mock.calls[0]?.[0]?.variables;
      expect(vars).toMatchObject({ id: '2', role: UserRole.Finance });
    });
  });

  describe('loadTablePage', () => {
    it('populates tableRows and tableMeta from the query result', async () => {
      setup({
        data: {
          users: {
            content: [{ id: '1', fullName: 'Alice Smith', email: 'a@t.com' }],
            meta: { totalElements: 1, totalPages: 1, currentPage: 0 },
          },
        },
      });
      await service.loadTablePage();
      expect(service.tableRows()).toHaveLength(1);
      expect(service.tableMeta().totalElements).toBe(1);
    });

    it('sends the current page and page size', async () => {
      setup();
      service.goToPage(2);
      await service.loadTablePage();
      const vars = mockApollo.query.mock.calls.at(-1)?.[0]?.variables;
      expect(vars.input.page).toBe(1);
    });
  });

  describe('goToPage / nextPage / prevPage / setPageSize', () => {
    it('goToPage sets currentPage', () => {
      setup();
      service.goToPage(3);
      expect(service.currentPage()).toBe(3);
    });

    it('prevPage does not go below page 1', () => {
      setup();
      service.prevPage();
      expect(service.currentPage()).toBe(1);
    });

    it('setPageSize resets currentPage to 1', () => {
      setup();
      service.goToPage(3);
      service.setPageSize(25);
      expect(service.pageSize()).toBe(25);
      expect(service.currentPage()).toBe(1);
    });
  });

  describe('removeRole', () => {
    it('replaces the user with the demoted one on success', async () => {
      setup(
        { data: { users: { content: [{ id: '1', fullName: 'Alice', email: 'a@t.com' }] } } },
        {
          data: {
            removeUserRole: { id: '1', fullName: 'Alice', email: 'a@t.com', role: 'EMPLOYEE' },
          },
        },
      );
      await service.load();
      await service.removeRole('1');
      expect(service.users()[0].role).toBe('EMPLOYEE');
    });

    it('throws when removeUserRole data is null', async () => {
      setup(undefined, { data: { removeUserRole: null } });
      await expect(service.removeRole('1')).rejects.toThrow('Failed to remove user role.');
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
      await service.removeRole('3');
      const vars = mockApollo.mutate.mock.calls[0]?.[0]?.variables;
      expect(vars).toMatchObject({ id: '3' });
    });
  });
});
