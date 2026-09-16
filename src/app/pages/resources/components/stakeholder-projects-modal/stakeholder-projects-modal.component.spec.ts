import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { StakeholderProjectsModalComponent } from './stakeholder-projects-modal.component';
import { ProjectsService } from '@core/services/resources/projects.service';
import { StakeholdersService } from '@core/services/resources/stakeholders.service';
import type { Project } from '@core/types/project.types';
import type { Stakeholder } from '@core/types/stakeholder.types';

const makeProject = (overrides: Partial<Project> = {}): Project => ({
  id: 'p-1',
  name: 'Internal Tooling',
  type: 'Internal',
  bonusEligibility: 'Internal Approved',
  status: 'Active',
  ...overrides,
});

const PROJECTS: Project[] = [
  makeProject({ id: 'p-1', name: 'Internal Tooling', type: 'Internal' }),
  makeProject({ id: 'p-2', name: 'Client Portal', type: 'External' }),
  makeProject({ id: 'p-3', name: 'Onboarding Program', type: 'Training' }),
];

const makeStakeholder = (overrides: Partial<Stakeholder> = {}): Stakeholder => ({
  id: 's-1',
  name: 'Jane Doe',
  email: 'jane@amalitech.com',
  projectIds: [],
  ...overrides,
});

describe('StakeholderProjectsModalComponent', () => {
  let mockProjectsSvc: { getAllProjects: ReturnType<typeof vi.fn> };
  let mockStakeholdersSvc: {
    attachToProjects: ReturnType<typeof vi.fn>;
    detachFromProjects: ReturnType<typeof vi.fn>;
  };

  const create = async (stakeholder: Stakeholder = makeStakeholder()) => {
    const fixture = TestBed.createComponent(StakeholderProjectsModalComponent);
    fixture.componentRef.setInput('stakeholder', stakeholder);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    mockProjectsSvc = { getAllProjects: vi.fn().mockResolvedValue(PROJECTS) };
    mockStakeholdersSvc = {
      attachToProjects: vi.fn().mockResolvedValue(true),
      detachFromProjects: vi.fn().mockResolvedValue(true),
    };

    TestBed.configureTestingModule({
      imports: [StakeholderProjectsModalComponent],
      providers: [
        provideRouter([]),
        { provide: StakeholdersService, useValue: mockStakeholdersSvc },
      ],
    });

    // ProjectsService is provided at the component level (its own @Component.providers),
    // which shadows a module-level override — must override the component's providers instead.
    TestBed.overrideComponent(StakeholderProjectsModalComponent, {
      set: { providers: [{ provide: ProjectsService, useValue: mockProjectsSvc }] },
    });
  });

  afterEach(() => vi.clearAllMocks());

  it('creates and loads all projects on init', async () => {
    const fixture = await create();
    expect(fixture.componentInstance).toBeTruthy();
    expect(mockProjectsSvc.getAllProjects).toHaveBeenCalled();
  });

  describe('projectItems', () => {
    it('only includes Internal-type projects, regardless of other project types loaded', async () => {
      const fixture = await create();
      expect(fixture.componentInstance['projectItems']()).toEqual([
        { id: 'p-1', name: 'Internal Tooling' },
      ]);
    });
  });

  describe('attachedProjects', () => {
    it('still shows an already-attached non-Internal project, unaffected by the Internal-only filter', async () => {
      const fixture = await create(makeStakeholder({ projectIds: ['p-2'] }));
      expect(fixture.componentInstance['attachedProjects']()).toEqual([
        expect.objectContaining({ id: 'p-2', name: 'Client Portal' }),
      ]);
    });
  });

  describe('onProjectsApplied()', () => {
    it('attaches newly selected projects', async () => {
      const fixture = await create(makeStakeholder({ id: 's-9' }));
      await fixture.componentInstance['onProjectsApplied'](new Set(['p-1']));
      expect(mockStakeholdersSvc.attachToProjects).toHaveBeenCalledWith('s-9', ['p-1']);
      expect(mockStakeholdersSvc.detachFromProjects).not.toHaveBeenCalled();
    });

    it('detaches deselected projects', async () => {
      const fixture = await create(makeStakeholder({ id: 's-9', projectIds: ['p-1'] }));
      await fixture.componentInstance['onProjectsApplied'](new Set());
      expect(mockStakeholdersSvc.detachFromProjects).toHaveBeenCalledWith('s-9', ['p-1']);
      expect(mockStakeholdersSvc.attachToProjects).not.toHaveBeenCalled();
    });
  });

  describe('onDocumentClick()', () => {
    it('emits closed when clicking the backdrop (inside host, outside modal content)', async () => {
      const fixture = await create();
      let closedCount = 0;
      fixture.componentInstance.closed.subscribe(() => closedCount++);
      const event = new MouseEvent('click');
      Object.defineProperty(event, 'target', { value: fixture.nativeElement, writable: false });
      fixture.componentInstance['onDocumentClick'](event);
      expect(closedCount).toBe(1);
    });

    it('does not emit closed when clicking inside the modal content', async () => {
      const fixture = await create();
      let closedCount = 0;
      fixture.componentInstance.closed.subscribe(() => closedCount++);
      const content = (fixture.nativeElement as HTMLElement).querySelector('[data-modal-content]');
      const event = new MouseEvent('click');
      Object.defineProperty(event, 'target', { value: content, writable: false });
      fixture.componentInstance['onDocumentClick'](event);
      expect(closedCount).toBe(0);
    });

    it('does not emit closed when clicking a truly external element', async () => {
      const fixture = await create();
      let closedCount = 0;
      fixture.componentInstance.closed.subscribe(() => closedCount++);
      const outside = document.createElement('div');
      document.body.appendChild(outside);
      const event = new MouseEvent('click');
      Object.defineProperty(event, 'target', { value: outside, writable: false });
      fixture.componentInstance['onDocumentClick'](event);
      expect(closedCount).toBe(0);
      document.body.removeChild(outside);
    });
  });
});
