import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { ProjectDetailModalComponent } from './project-detail-modal.component';
import { Project } from '@core/types/project.types';
import type { Stakeholder } from '@core/types/stakeholder.types';
import { StakeholdersService } from '@core/services/resources/stakeholders.service';
import { UserService } from '@core/services/user/user.service';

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
  let mockStakeholdersSvc: {
    stakeholders: ReturnType<typeof signal<readonly Stakeholder[]>>;
    load: ReturnType<typeof vi.fn>;
    attachToProjects: ReturnType<typeof vi.fn>;
    detachFromProjects: ReturnType<typeof vi.fn>;
  };
  let mockUserSvc: { role: ReturnType<typeof signal<string>> };

  beforeEach(async () => {
    mockStakeholdersSvc = {
      stakeholders: signal<readonly Stakeholder[]>([]),
      load: vi.fn().mockResolvedValue(undefined),
      attachToProjects: vi.fn().mockResolvedValue(true),
      detachFromProjects: vi.fn().mockResolvedValue(true),
    };
    mockUserSvc = { role: signal('ADMIN') };

    await TestBed.configureTestingModule({
      imports: [ProjectDetailModalComponent],
      providers: [
        provideRouter([]),
        { provide: StakeholdersService, useValue: mockStakeholdersSvc },
        { provide: UserService, useValue: mockUserSvc },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProjectDetailModalComponent);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('project', MOCK_PROJECT);
    fixture.detectChanges();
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

  describe('stakeholders', () => {
    it('loads stakeholders on init when none are loaded yet', () => {
      expect(mockStakeholdersSvc.load).toHaveBeenCalledOnce();
    });

    it('does not reload when stakeholders are already present', () => {
      mockStakeholdersSvc.stakeholders.set([
        { id: 's-1', name: 'Jane', email: 'jane@client.com', title: null, projectIds: [] },
      ]);
      const freshFixture = TestBed.createComponent(ProjectDetailModalComponent);
      freshFixture.componentRef.setInput('project', MOCK_PROJECT);
      mockStakeholdersSvc.load.mockClear();
      freshFixture.detectChanges();
      expect(mockStakeholdersSvc.load).not.toHaveBeenCalled();
    });

    it('lists only stakeholders attached to this project', () => {
      mockStakeholdersSvc.stakeholders.set([
        { id: 's-1', name: 'Jane', email: 'j@c.com', title: null, projectIds: [MOCK_PROJECT.id] },
        { id: 's-2', name: 'Bob', email: 'b@c.com', title: null, projectIds: ['other-project'] },
      ]);
      fixture.detectChanges();
      const content = fixture.nativeElement.textContent;
      expect(content).toContain('Jane');
      expect(content).not.toContain('Bob');
    });

    it('shows the manage control for admins', () => {
      const manageButton = fixture.nativeElement.querySelector('auts-checkbox-dropdown');
      expect(manageButton).toBeTruthy();
    });

    it('hides the manage control for roles without permission', () => {
      mockUserSvc.role.set('STAFFING_TEAM');
      fixture.detectChanges();
      const manageButton = fixture.nativeElement.querySelector('auts-checkbox-dropdown');
      expect(manageButton).toBeFalsy();
    });

    describe('onStakeholdersApplied()', () => {
      it('attaches newly selected stakeholders', async () => {
        mockStakeholdersSvc.stakeholders.set([
          { id: 's-1', name: 'Jane', email: 'j@c.com', title: null, projectIds: [] },
        ]);
        fixture.detectChanges();
        await component['onStakeholdersApplied'](new Set(['s-1']));
        expect(mockStakeholdersSvc.attachToProjects).toHaveBeenCalledWith('s-1', [MOCK_PROJECT.id]);
        expect(mockStakeholdersSvc.detachFromProjects).not.toHaveBeenCalled();
      });

      it('detaches deselected stakeholders', async () => {
        mockStakeholdersSvc.stakeholders.set([
          { id: 's-1', name: 'Jane', email: 'j@c.com', title: null, projectIds: [MOCK_PROJECT.id] },
        ]);
        fixture.detectChanges();
        await component['onStakeholdersApplied'](new Set());
        expect(mockStakeholdersSvc.detachFromProjects).toHaveBeenCalledWith('s-1', [
          MOCK_PROJECT.id,
        ]);
        expect(mockStakeholdersSvc.attachToProjects).not.toHaveBeenCalled();
      });

      it('does nothing for stakeholders whose membership is unchanged', async () => {
        mockStakeholdersSvc.stakeholders.set([
          { id: 's-1', name: 'Jane', email: 'j@c.com', title: null, projectIds: [MOCK_PROJECT.id] },
        ]);
        fixture.detectChanges();
        await component['onStakeholdersApplied'](new Set(['s-1']));
        expect(mockStakeholdersSvc.attachToProjects).not.toHaveBeenCalled();
        expect(mockStakeholdersSvc.detachFromProjects).not.toHaveBeenCalled();
      });
    });
  });
});
