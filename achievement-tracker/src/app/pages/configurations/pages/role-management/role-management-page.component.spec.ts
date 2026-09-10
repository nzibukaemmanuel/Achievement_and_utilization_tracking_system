import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { RoleManagementPageComponent } from './role-management-page.component';
import { UserRoleService } from '@core/services/user/user-role.service';

const mockUserRoleService = {
  users: signal([]),
  loading: signal(false),
  tableRows: signal([]),
  tableLoading: signal(false),
  tableMeta: signal({ totalElements: 0, totalPages: 1, currentPage: 0 }),
  currentPage: signal(1),
  pageSize: signal(10),
  totalPages: signal(1),
  pageRangeEnd: signal(0),
  pageNumbers: signal([1]),
  load: () => Promise.resolve(),
  loadIfNeeded: () => Promise.resolve(),
  loadTablePage: () => Promise.resolve(),
  addUser: () => Promise.resolve(),
  updateRole: () => Promise.resolve(),
  removeRole: () => Promise.resolve(),
  goToPage: () => {},
  nextPage: () => {},
  prevPage: () => {},
  setPageSize: () => {},
};

describe('RoleManagementPageComponent', () => {
  const create = () => {
    const fixture = TestBed.configureTestingModule({
      imports: [RoleManagementPageComponent],
      providers: [
        { provide: ActivatedRoute, useValue: {} },
        { provide: UserRoleService, useValue: mockUserRoleService },
      ],
    }).createComponent(RoleManagementPageComponent);

    fixture.detectChanges();
    return fixture;
  };

  it('renders the role management empty state', async () => {
    const fixture = create();
    await fixture.whenStable();
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('Nothing Here Yet');
    expect(text).toContain(
      "You haven't added any items. Get started by creating your first entry.",
    );
  });

  it('renders the search input and role filter', () => {
    const fixture = create();
    const input = fixture.nativeElement.querySelector(
      '#role-management-search',
    ) as HTMLInputElement;
    const filterSelect = fixture.nativeElement.querySelector('select') as HTMLSelectElement;

    expect(input?.placeholder).toBe('Search by user name');
    expect(filterSelect?.getAttribute('aria-label')).toBe('Role');
  });

  it('updates the store search query on search change', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['onSearchChange']('alice');
    expect(comp['store'].searchQuery()).toBe('alice');
  });

  it('sets lastEditedItem when edit action invoked', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const item = {
      id: '99',
      userName: 'Edit Me',
      userEmail: 'edit@example.com',
      userInitials: 'EM',
      role: 'Admin',
      assignedAt: 'Now',
      assignedBy: 'Tester',
    };

    comp['onEditRole'](item);
    expect(comp['lastEditedItem']).toEqual(item);
  });

  it('builds table columns after view init', () => {
    const fixture = create();
    const comp = fixture.componentInstance;

    expect(comp['tableColumns']().length).toBeGreaterThan(0);
  });

  it('onCloseRoleModal clears the editingRoleItem', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const item = {
      id: '1',
      userName: 'Test',
      userEmail: 'test@test.com',
      userInitials: 'TT',
      role: 'ADMIN',
      assignedAt: '',
      assignedBy: '',
    };
    comp['onEditRole'](item);
    comp['onCloseRoleModal']();
    expect(comp['editingRoleItem']()).toBeNull();
    expect(comp['roleAssignmentSelectedRole']()).toBe('');
  });

  it('onConfirmRoleChange does nothing when no editing item', async () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    await comp['onConfirmRoleChange']('ADMIN');
    expect(comp['editingRoleItem']()).toBeNull();
  });

  it('onConfirmRoleChange does nothing when newRole is empty', async () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const item = {
      id: '1',
      userName: 'Test',
      userEmail: 'test@test.com',
      userInitials: 'TT',
      role: 'ADMIN',
      assignedAt: '',
      assignedBy: '',
    };
    comp['editingRoleItem'].set(item);
    await comp['onConfirmRoleChange']('');
    expect(comp['editingRoleItem']()).toEqual(item);
  });

  it('filteredUsers filters by search query', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['onSearchChange']('nonexistent');
    expect(comp['store'].filteredUsers().length).toBe(0);
  });

  it('hasUsers returns false for empty data', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    expect(comp['store'].hasUsers()).toBe(false);
  });
});
