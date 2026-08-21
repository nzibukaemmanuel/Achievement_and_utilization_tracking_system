import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { ProjectDetailModalComponent } from './project-detail-modal.component';
import { EmployeesService } from '@core/services/resources/employees.service';
import { ResourcesStore } from '@store/resources.store';
import { Project } from '@core/types/project.types';
import type { Assignment } from '@core/types/resource.types';

const MOCK_PROJECT: Project = {
  id: 'proj-001',
  name: 'Zebrabox',
  type: 'External',
  bonusEligibility: 'Client',
  clientName: 'Zebrabox AG',
  status: 'Active',
};

const makeAssignment = (overrides: Partial<Assignment> = {}): Assignment => ({
  id: 'assign-1',
  employee: { id: 'emp-1' },
  project: { id: 'proj-001', name: 'Zebrabox' },
  startDate: null,
  endDate: null,
  capacity: 100,
  status: 'ACTIVE',
  billabilityStatus: null,
  ...overrides,
});

describe('ProjectDetailModalComponent', () => {
  let fixture: ComponentFixture<ProjectDetailModalComponent>;
  let component: ProjectDetailModalComponent;
  let mockEmployeesSvc: {
    assignments: ReturnType<typeof signal<Assignment[]>>;
  };
  let mockResourcesStore: { loadTab: ReturnType<typeof vi.fn> };

  const create = (project: Project = MOCK_PROJECT) => {
    fixture = TestBed.createComponent(ProjectDetailModalComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('project', project);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(async () => {
    mockEmployeesSvc = { assignments: signal([]) };
    mockResourcesStore = { loadTab: vi.fn().mockResolvedValue(undefined) };

    await TestBed.configureTestingModule({
      imports: [ProjectDetailModalComponent],
      providers: [
        provideRouter([]),
        { provide: EmployeesService, useValue: mockEmployeesSvc },
        { provide: ResourcesStore, useValue: mockResourcesStore },
      ],
    }).compileComponents();

    create();
  });

  afterEach(() => vi.clearAllMocks());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render the project name', () => {
    const content = fixture.nativeElement.textContent;
    expect(content).toContain('Zebrabox');
  });

  it('should render "Client" as the project type label for the backend "External" type', () => {
    const content = fixture.nativeElement.textContent;
    expect(content).toContain('Project Type: Client');
  });

  it('renders formatted start and end dates', () => {
    create({ ...MOCK_PROJECT, startDate: '2025-12-01', endDate: '2025-12-31' });
    const content = fixture.nativeElement.textContent;
    expect(content).toContain('Start Date: 1 December 2025');
    expect(content).toContain('End Date: 31 December 2025');
  });

  it('renders a dash when start and end dates are missing', () => {
    const content = fixture.nativeElement.textContent;
    expect(content).toContain('Start Date: —');
    expect(content).toContain('End Date: —');
  });

  it('requests the employees tab to load on creation', () => {
    expect(mockResourcesStore.loadTab).toHaveBeenCalledWith('employees');
  });

  it('counts distinct active employees assigned to this project', () => {
    mockEmployeesSvc.assignments.set([
      makeAssignment({ employee: { id: 'emp-1' } }),
      makeAssignment({ employee: { id: 'emp-2' } }),
      makeAssignment({ employee: { id: 'emp-1' } }), // duplicate assignment for the same employee
    ]);
    fixture.detectChanges();

    const content = fixture.nativeElement.textContent;
    expect(content).toContain('Employees Onboard: 2');
  });

  it('excludes non-active assignments and assignments for other projects', () => {
    mockEmployeesSvc.assignments.set([
      makeAssignment({ employee: { id: 'emp-1' }, status: 'COMPLETED' }),
      makeAssignment({
        employee: { id: 'emp-2' },
        project: { id: 'other-project', name: 'Other' },
      }),
    ]);
    fixture.detectChanges();

    const content = fixture.nativeElement.textContent;
    expect(content).toContain('Employees Onboard: 0');
  });

  it('should emit close when the X button is clicked', () => {
    let emitted = false;
    component.modalClose.subscribe(() => (emitted = true));

    const closeButton = fixture.nativeElement.querySelector(
      'auts-button[aria-label="Close modal"] button',
    ) as HTMLButtonElement;
    closeButton.click();

    expect(emitted).toBe(true);
  });
});
