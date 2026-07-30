import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ProjectDetailModalComponent } from './project-detail-modal.component';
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

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProjectDetailModalComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(ProjectDetailModalComponent);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('project', MOCK_PROJECT);
    fixture.detectChanges();
  });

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

  it('should render "Yes" for bonus eligible when eligibility is not Internal Unapproved', () => {
    const content = fixture.nativeElement.textContent;
    expect(content).toContain('Yes');
  });

  it('should render "No" for bonus eligible when eligibility is Internal Unapproved', () => {
    const unapprovedProject: Project = { ...MOCK_PROJECT, bonusEligibility: 'Internal Unapproved' };
    fixture.componentRef.setInput('project', unapprovedProject);
    fixture.detectChanges();

    const content = fixture.nativeElement.textContent;
    expect(content).toContain('No');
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
