import { TestBed } from '@angular/core/testing';
import { EmployeesTabComponent } from './employees-tab.component';
import type { Employee } from '@resources/types/employee.types';

const makeEmployee = (overrides: Partial<Employee> = {}): Employee => ({
  id: 'e-1',
  name: 'Alice Boateng',
  initials: 'AB',
  position: 'Expert',
  isBillable: true,
  projectAssignments: [],
  ...overrides,
});

describe('EmployeesTabComponent', () => {
  const create = (employees: Employee[] = []) => {
    const fixture = TestBed.createComponent(EmployeesTabComponent);
    fixture.componentRef.setInput('allEmployees', employees);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [EmployeesTabComponent] });
  });

  afterEach(() => vi.clearAllMocks());

  it('renders without errors', () => {
    expect(() => create()).not.toThrow();
  });

  describe('filteredEmployees computed', () => {
    it('returns all employees when search query is empty', () => {
      const employees = [
        makeEmployee({ id: 'e-1' }),
        makeEmployee({ id: 'e-2', name: 'Bob Mensah', initials: 'BM' }),
      ];
      const fixture = create(employees);
      expect(fixture.componentInstance['filteredEmployees']()).toHaveLength(2);
    });

    it('filters employees by search query (case-insensitive)', () => {
      const employees = [
        makeEmployee({ name: 'Alice Boateng', initials: 'AB' }),
        makeEmployee({ id: 'e-2', name: 'Bob Mensah', initials: 'BM' }),
      ];
      const fixture = create(employees);
      fixture.componentInstance['searchQuery'].set('alice');
      expect(fixture.componentInstance['filteredEmployees']()).toHaveLength(1);
      expect(fixture.componentInstance['filteredEmployees']()[0]?.name).toBe('Alice Boateng');
    });

    it('returns empty when no employee matches the query', () => {
      const employees = [makeEmployee()];
      const fixture = create(employees);
      fixture.componentInstance['searchQuery'].set('xyz');
      expect(fixture.componentInstance['filteredEmployees']()).toHaveLength(0);
    });
  });

  describe('openEmployeeDetail()', () => {
    it('sets the selected employee', () => {
      const employee = makeEmployee();
      const fixture = create([employee]);
      fixture.componentInstance['openEmployeeDetail'](employee);
      expect(fixture.componentInstance['selectedEmployee']()).toBe(employee);
    });
  });

  describe('closeEmployeeDetail()', () => {
    it('clears the selected employee', () => {
      const employee = makeEmployee();
      const fixture = create([employee]);
      fixture.componentInstance['selectedEmployee'].set(employee);
      fixture.componentInstance['closeEmployeeDetail']();
      expect(fixture.componentInstance['selectedEmployee']()).toBeNull();
    });
  });

  describe('onSearch()', () => {
    it('updates search query and resets pagination', () => {
      const employees = Array.from({ length: 15 }, (_, i) =>
        makeEmployee({ id: `e-${i}`, name: `Employee ${i}`, initials: 'EX' }),
      );
      const fixture = create(employees);
      fixture.componentInstance['pagination'].goTo(2);
      fixture.componentInstance['onSearch']('Employee 1');
      expect(fixture.componentInstance['searchQuery']()).toBe('Employee 1');
      expect(fixture.componentInstance['pagination'].currentPage()).toBe(1);
    });
  });

  describe('onPositionFilter()', () => {
    it('emits seniorityFilterChange and resets pagination', () => {
      const emitted: string[] = [];
      const fixture = create([makeEmployee()]);
      fixture.componentInstance.seniorityFilterChange.subscribe((v: string) => emitted.push(v));

      fixture.componentInstance['onPositionFilter']('Senior');
      expect(emitted).toEqual(['Senior']);
      expect(fixture.componentInstance['pagination'].currentPage()).toBe(1);
    });
  });

  describe('navigateToPage()', () => {
    it('navigates to the given page number', () => {
      const employees = Array.from({ length: 15 }, (_, i) =>
        makeEmployee({ id: `e-${i}`, name: `Employee ${i}`, initials: 'EX' }),
      );
      const fixture = create(employees);
      fixture.componentInstance['navigateToPage'](2);
      expect(fixture.componentInstance['pagination'].currentPage()).toBe(2);
    });

    it('ignores ellipsis (string) values', () => {
      const employees = Array.from({ length: 15 }, (_, i) =>
        makeEmployee({ id: `e-${i}`, name: `Employee ${i}`, initials: 'EX' }),
      );
      const fixture = create(employees);
      fixture.componentInstance['navigateToPage']('...');
      expect(fixture.componentInstance['pagination'].currentPage()).toBe(1);
    });
  });

  describe('getPageButtonClasses()', () => {
    it('returns active classes for the current page', () => {
      const fixture = create([makeEmployee()]);
      const classes = fixture.componentInstance['getPageButtonClasses'](1);
      expect(classes).toContain('bg-brandDarkBlue-100');
    });

    it('returns inactive classes for other pages', () => {
      const fixture = create([makeEmployee()]);
      const classes = fixture.componentInstance['getPageButtonClasses'](5);
      expect(classes).toContain('bg-brandBase-50');
    });
  });
});
