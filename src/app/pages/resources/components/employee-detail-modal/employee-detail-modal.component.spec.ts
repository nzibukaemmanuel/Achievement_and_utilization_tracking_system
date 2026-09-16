import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { EmployeeDetailModalComponent } from './employee-detail-modal.component';
import type { Employee } from '@core/types/employee.types';

const MOCK_EMPLOYEE: Employee = {
  id: 'emp-001',
  name: 'Kristin Watson',
  initials: 'KW',
  position: { id: 'sl-sa', name: 'Senior Associate' },
  country: 'Ghana',
  projectAssignments: [
    {
      projectName: 'Telekom Onboarding App',
      status: 'Active',
      startDate: '01/04/2026',
      endDate: '01/08/2026',
      capacity: '50%',
      billabilityStatus: 'Not Billable',
    },
    {
      projectName: 'ZebraBox',
      status: 'Completed',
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

  it('should render employee position', () => {
    const content = fixture.nativeElement.textContent;
    expect(content).toContain('Senior Associate');
  });

  it('should render Project Assignments heading', () => {
    const content = fixture.nativeElement.textContent;
    expect(content).toContain('Project Assignments');
  });

  it('should render project names', () => {
    const content = fixture.nativeElement.textContent;
    expect(content).toContain('Telekom Onboarding App');
    expect(content).toContain('ZebraBox');
  });

  it('should render Active badge for active projects', () => {
    const content = fixture.nativeElement.textContent;
    expect(content).toContain('Active');
  });

  it('should render Completed badge for completed projects', () => {
    const content = fixture.nativeElement.textContent;
    expect(content).toContain('Completed');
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
