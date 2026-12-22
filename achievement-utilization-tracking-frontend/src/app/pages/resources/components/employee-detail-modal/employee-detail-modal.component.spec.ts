import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { EmployeeDetailModalComponent } from './employee-detail-modal.component';
import { toLocalIsoDate } from '@helpers/date.utils';
import { TooltipComponent } from '@shared/ui-kit/tooltip/tooltip.component';
import type { Employee } from '@core/types/employee.types';

const MOCK_EMPLOYEE: Employee = {
  id: 'emp-001',
  name: 'Kristin Watson',
  initials: 'KW',
  position: { id: 'sl-sa', name: 'Senior Associate' },
  country: 'Ghana',
  projectAssignments: [
    {
      id: 'a-1',
      projectName: 'Telekom Onboarding App',
      status: 'Active',
      startDate: '01/04/2026',
      endDate: '2999-12-31',
      capacity: '50%',
      billabilityStatus: 'Not Billable',
    },
    {
      id: 'a-2',
      projectName: 'ZebraBox',
      status: 'Inactive',
      startDate: '01/01/2026',
      endDate: '01/04/2026',
      capacity: '100%',
      billabilityStatus: 'Billable',
    },
  ],
};

describe('EmployeeDetailModalComponent', () => {
  let fixture: ComponentFixture<EmployeeDetailModalComponent>;
  let component: EmployeeDetailModalComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeDetailModalComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(EmployeeDetailModalComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('employee', MOCK_EMPLOYEE);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render employee name and initials', () => {
    const content = fixture.nativeElement.textContent;
    expect(content).toContain('Kristin Watson');
    expect(content).toContain('KW');
  });

  it.each([
    ['employee position', 'Senior Associate'],
    ['Project Assignments heading', 'Project Assignments'],
    ['Active badge for active projects', 'Active'],
    ['Inactive badge for inactive projects', 'Inactive'],
  ])('should render %s', (_label, expected) => {
    expect(fixture.nativeElement.textContent).toContain(expected);
  });

  it('does not label any assignment as Completed', () => {
    expect(fixture.nativeElement.textContent).not.toContain('Completed');
  });

  it('shows a green Active badge and a gray Inactive badge', () => {
    const badges = Array.from(
      fixture.nativeElement.querySelectorAll('auts-badge span'),
    ) as HTMLElement[];
    const active = badges.find((b) => b.textContent?.trim() === 'Active');
    const inactive = badges.find((b) => b.textContent?.trim() === 'Inactive');

    expect(active?.className).toContain('bg-green-50');
    expect(inactive?.className).toContain('bg-brandGray-50');
  });

  it('wraps only the Inactive badge in a tooltip that explains the bonus rule', () => {
    const tooltips = fixture.debugElement.queryAll(By.directive(TooltipComponent));

    expect(tooltips.length).toBe(1);
    expect(tooltips[0].nativeElement.textContent).toContain('Inactive');
    expect(tooltips[0].componentInstance.text()).toBe(
      'Inactive in RMS. Still counted in the bonus calculation for months up to the last month with Clock-IT hours.',
    );
  });

  it('lists Active assignments before Inactive ones', () => {
    const inactiveFirst: Employee = {
      ...MOCK_EMPLOYEE,
      projectAssignments: [...MOCK_EMPLOYEE.projectAssignments].reverse(),
    };
    fixture.componentRef.setInput('employee', inactiveFirst);
    fixture.detectChanges();

    const names = Array.from(fixture.nativeElement.querySelectorAll('li')).map((li) =>
      (li as HTMLElement).textContent?.includes('Telekom') ? 'active' : 'inactive',
    );
    expect(names).toEqual(['active', 'inactive']);
  });

  describe('Ended marker', () => {
    const withAssignment = (status: 'Active' | 'Inactive', endDate: string): void => {
      fixture.componentRef.setInput('employee', {
        ...MOCK_EMPLOYEE,
        projectAssignments: [{ ...MOCK_EMPLOYEE.projectAssignments[0], status, endDate }],
      });
      fixture.detectChanges();
    };
    const badgeLabels = (): string[] =>
      Array.from(fixture.nativeElement.querySelectorAll('auts-badge span')).map((b) =>
        ((b as HTMLElement).textContent ?? '').trim(),
      );

    it('marks an Active assignment whose end date has passed as Ended', () => {
      withAssignment('Active', '2020-01-31');

      expect(badgeLabels()).toEqual(['Ended', 'Active']);
    });

    it.each([
      ['an Active assignment that has not ended yet', 'Active', '2999-12-31'],
      ['an Active assignment with no end date', 'Active', ''],
      ['an Inactive assignment with a past end date', 'Inactive', '2020-01-31'],
    ] as const)('does not mark %s as Ended', (_label, status, endDate) => {
      withAssignment(status, endDate);

      expect(badgeLabels()).not.toContain('Ended');
    });

    it('does not mark an Active assignment ending today as Ended', () => {
      withAssignment('Active', toLocalIsoDate(new Date()));

      expect(badgeLabels()).not.toContain('Ended');
    });
  });

  it('should render project names', () => {
    const content = fixture.nativeElement.textContent;
    expect(content).toContain('Telekom Onboarding App');
    expect(content).toContain('ZebraBox');
  });

  it('should render project details labels', () => {
    const content = fixture.nativeElement.textContent;
    expect(content).toContain('Start Date');
    expect(content).toContain('End Date');
    expect(content).toContain('Capacity');
    expect(content).toContain('Billability Status');
  });

  it('should render project detail values', () => {
    const content = fixture.nativeElement.textContent;
    expect(content).toContain('01/04/2026');
    expect(content).toContain('50%');
    expect(content).toContain('Not Billable');
    expect(content).toContain('Billable');
  });

  it('renders nothing while loading', () => {
    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-modal-content]')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Telekom Onboarding App');
  });

  it('should emit modalClose when close button is clicked', () => {
    let emitted = false;
    component.modalClose.subscribe(() => (emitted = true));

    const closeButton = fixture.nativeElement.querySelector(
      'auts-button button[aria-label="Close modal"]',
    ) as HTMLButtonElement;
    closeButton.click();

    expect(emitted).toBe(true);
  });
});
