import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import type { RoleAssignment } from '@core/types/role-management.types';
import { RoleManagementPageComponent } from './role-management-page.component';

describe('RoleManagementPageComponent', () => {
  const create = () => {
    const fixture = TestBed.configureTestingModule({
      imports: [RoleManagementPageComponent],
      providers: [{ provide: ActivatedRoute, useValue: {} }],
    }).createComponent(RoleManagementPageComponent);

    fixture.detectChanges();
    return fixture;
  };

  it('renders the role management empty state', () => {
    const fixture = create();
    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('Nothing Here Yet');
    expect(text).toContain(
      "You haven't added any items. Get started by creating your first entry.",
    );
  });

  it('renders the search input and role filter', () => {
    const fixture = create();
    const input = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
    const filterButton = fixture.nativeElement.querySelector('button[aria-haspopup="listbox"]');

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

    // totalPages should be 1 for empty data, ensure methods don't break
    comp['onNextPage']();
    expect(comp['currentPage']()).toBe(1);

    comp['onPageClick'](1);
    expect(comp['currentPage']()).toBe(1);

    // simulate larger dataset by seeding allData
    comp['allData'].set(
      Array.from({ length: 25 }, (_, i) => ({
        id: String(i + 1),
        userName: `User ${i + 1}`,
        userEmail: `user${i + 1}@example.com`,
        userInitials: `U${i + 1}`,
        role: 'HR',
        assignedAt: '1 Jan',
        assignedBy: 'Admin',
      })),
    );
    fixture.detectChanges();

    // go to page 2
    comp['onPageClick'](2);
    expect(comp['currentPage']()).toBe(2);

    comp['onPrevPage']();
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
    } satisfies RoleAssignment;

    comp['onEditRole'](item);
    expect(comp['lastEditedItem']).toEqual(item);
  });

  it('builds table columns after view init', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    // ngAfterViewInit should have set the tableColumns
    expect(comp['tableColumns']().length).toBeGreaterThan(0);
  });
});
