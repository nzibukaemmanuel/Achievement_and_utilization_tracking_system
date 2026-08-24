import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { RoleManagementPageComponent } from './role-management-page.component';
import { UserRoleService } from '@core/services/user/user-role.service';

const mockUserRoleService = {
  users: signal([]),
  loading: signal(false),
  load: () => Promise.resolve(),
  loadIfNeeded: () => Promise.resolve(),
  addUser: () => Promise.resolve(),
  updateRole: () => Promise.resolve(),
  removeRole: () => Promise.resolve(),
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
    const filterButton = fixture.nativeElement.querySelector('button[aria-haspopup="menu"]');

    expect(input?.placeholder).toBe('Search by user name');
    expect(filterButton?.textContent?.trim()).toBe('Role');
  });

  it('updates searchTerm and resets page on search change', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['onSearchChange']('alice');
    expect(comp['searchTerm']()).toBe('alice');
    expect(comp['currentPage']()).toBe(1);
  });

  it('navigates pages with prev/next/go and page click', () => {
    const fixture = create();
    const comp = fixture.componentInstance;

    comp['onNextPage']();
    expect(comp['currentPage']()).toBe(1);

    comp['onPageClick'](1);
    expect(comp['currentPage']()).toBe(1);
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

  it('onPrevPage does not go below page 1', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['currentPage'].set(1);
    comp['onPrevPage']();
    expect(comp['currentPage']()).toBe(1);
  });

  it('onPrevPage decrements page when above 1', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['currentPage'].set(3);
    comp['onPrevPage']();
    expect(comp['currentPage']()).toBe(2);
  });

  it('onPageClick does nothing for "..."', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['currentPage'].set(2);
    comp['onPageClick']('...');
    expect(comp['currentPage']()).toBe(2);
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

  it('filteredData filters by searchTerm', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['onSearchChange']('nonexistent');
    expect(comp['filteredData']().length).toBe(0);
  });

  it('paginatedData slices filteredData based on currentPage', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    expect(comp['paginatedData']().length).toBe(0);
  });

  it('totalPages returns 0 for empty data', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    expect(comp['totalPages']()).toBe(0);
  });

  it('hasData returns false for empty data', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    expect(comp['hasData']()).toBe(false);
  });

  it('onDeleteRole sets pendingDeleteItem', () => {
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
    comp['onDeleteRole'](item);
    expect(comp['pendingDeleteItem']()).toEqual(item);
  });

  it('onCancelDeleteRole clears pendingDeleteItem', () => {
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
    comp['onDeleteRole'](item);
    comp['onCancelDeleteRole']();
    expect(comp['pendingDeleteItem']()).toBeNull();
  });

  it('onConfirmDeleteRole does nothing when no pending item', async () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const removeRoleSpy = vi.spyOn(mockUserRoleService, 'removeRole');
    await comp['onConfirmDeleteRole']();
    expect(removeRoleSpy).not.toHaveBeenCalled();
  });

  it('onConfirmDeleteRole calls store.removeRole and clears pendingDeleteItem', async () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const removeRoleSpy = vi.spyOn(mockUserRoleService, 'removeRole').mockResolvedValue(undefined);
    const item = {
      id: '42',
      userName: 'Test',
      userEmail: 'test@test.com',
      userInitials: 'TT',
      role: 'ADMIN',
      assignedAt: '',
      assignedBy: '',
    };
    comp['onDeleteRole'](item);
    await comp['onConfirmDeleteRole']();
    expect(removeRoleSpy).toHaveBeenCalledWith('42');
    expect(comp['pendingDeleteItem']()).toBeNull();
    expect(comp['deletingRole']()).toBe(false);
  });
});
