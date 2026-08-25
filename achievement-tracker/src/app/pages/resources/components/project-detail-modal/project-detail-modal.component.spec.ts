import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ProjectDetailModalComponent } from './project-detail-modal.component';
import { EmployeesService } from '@core/services/resources/employees.service';
import { Project } from '@core/types/project.types';

const MOCK_PROJECT: Project = {
  id: 'proj-001',
  name: 'Zebrabox',
  type: 'External',
  bonusEligibility: 'Client',
  clientName: 'Zebrabox AG',
  status: 'Active',
};

describe('ProjectDetailModalComponent', () => {
  let fixture: ComponentFixture<ProjectDetailModalComponent>;
  let component: ProjectDetailModalComponent;
  let mockEmployeesSvc: {
    getActiveAssignmentEmployeeCount: ReturnType<typeof vi.fn>;
  };

  const create = (project: Project = MOCK_PROJECT) => {
    fixture = TestBed.createComponent(ProjectDetailModalComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('project', project);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(async () => {
    mockEmployeesSvc = { getActiveAssignmentEmployeeCount: vi.fn().mockResolvedValue(0) };

    await TestBed.configureTestingModule({
      imports: [ProjectDetailModalComponent],
      providers: [provideRouter([]), { provide: EmployeesService, useValue: mockEmployeesSvc }],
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

  it('fetches the active employee count scoped to this project on creation', () => {
    expect(mockEmployeesSvc.getActiveAssignmentEmployeeCount).toHaveBeenCalledWith('proj-001');
  });

  it('renders the resolved employee onboard count', async () => {
    mockEmployeesSvc.getActiveAssignmentEmployeeCount.mockResolvedValue(2);
    create();
    await fixture.whenStable();
    fixture.detectChanges();

    const content = fixture.nativeElement.textContent;
    expect(content).toContain('Employees Onboard: 2');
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
