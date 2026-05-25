import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ProjectsTabComponent } from './projects-tab.component';
import type { Project } from '@resources/types/project.types';

const makeProject = (overrides: Partial<Project> = {}): Project => ({
  id: 'p-1',
  name: 'Acme App',
  clientName: 'Acme Corp',
  projectType: 'Client',
  bonusEligibility: 'Client',
  status: 'Active',
  ...overrides,
});

describe('ProjectsTabComponent', () => {
  const create = (projects: Project[] = []) => {
    const fixture = TestBed.createComponent(ProjectsTabComponent);
    fixture.componentRef.setInput('allProjects', projects);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ProjectsTabComponent],
      providers: [provideRouter([])],
    });
  });

  afterEach(() => vi.clearAllMocks());

  it('renders without errors', () => {
    expect(() => create()).not.toThrow();
  });

  describe('filteredProjects computed', () => {
    it('returns all projects when search query is empty', () => {
      const projects = [makeProject(), makeProject({ id: 'p-2', name: 'Beta App' })];
      const fixture = create(projects);
      expect(fixture.componentInstance['filteredProjects']()).toHaveLength(2);
    });

    it('filters projects by name (case-insensitive)', () => {
      const projects = [
        makeProject({ name: 'Acme App' }),
        makeProject({ id: 'p-2', name: 'Beta App' }),
      ];
      const fixture = create(projects);
      fixture.componentInstance['searchQuery'].set('beta');
      expect(fixture.componentInstance['filteredProjects']()).toHaveLength(1);
      expect(fixture.componentInstance['filteredProjects']()[0]?.name).toBe('Beta App');
    });
  });

  describe('onSearch()', () => {
    it('updates search query and resets pagination', () => {
      const projects = Array.from({ length: 15 }, (_, i) =>
        makeProject({ id: `p-${i}`, name: `Project ${i}` }),
      );
      const fixture = create(projects);
      fixture.componentInstance['pagination'].goTo(2);
      fixture.componentInstance['onSearch']('Project 5');
      expect(fixture.componentInstance['searchQuery']()).toBe('Project 5');
      expect(fixture.componentInstance['pagination'].currentPage()).toBe(1);
    });
  });

  describe('onTypeFilter()', () => {
    it('emits typeFilterChange and resets pagination', () => {
      const emitted: string[] = [];
      const fixture = create();
      fixture.componentInstance.typeFilterChange.subscribe((v: string) => emitted.push(v));

      fixture.componentInstance['onTypeFilter']('Client');
      expect(emitted).toEqual(['Client']);
      expect(fixture.componentInstance['pagination'].currentPage()).toBe(1);
    });
  });

  describe('openProjectDetail()', () => {
    it('sets the selected project', () => {
      const project = makeProject();
      const fixture = create([project]);
      fixture.componentInstance['openProjectDetail'](project);
      expect(fixture.componentInstance['selectedProject']()).toBe(project);
    });
  });

  describe('closeProjectDetail()', () => {
    it('clears the selected project', () => {
      const project = makeProject();
      const fixture = create([project]);
      fixture.componentInstance['selectedProject'].set(project);
      fixture.componentInstance['closeProjectDetail']();
      expect(fixture.componentInstance['selectedProject']()).toBeNull();
    });
  });

  describe('toggleBonusMenu()', () => {
    it('opens the menu for a project', () => {
      const fixture = create([makeProject()]);
      fixture.componentInstance['toggleBonusMenu']('p-1');
      expect(fixture.componentInstance['openMenuProjectId']()).toBe('p-1');
    });

    it('closes the menu when toggled again for the same project', () => {
      const fixture = create([makeProject()]);
      fixture.componentInstance['openMenuProjectId'].set('p-1');
      fixture.componentInstance['toggleBonusMenu']('p-1');
      expect(fixture.componentInstance['openMenuProjectId']()).toBeNull();
    });

    it('switches to a different project menu', () => {
      const fixture = create([makeProject()]);
      fixture.componentInstance['openMenuProjectId'].set('p-1');
      fixture.componentInstance['toggleBonusMenu']('p-2');
      expect(fixture.componentInstance['openMenuProjectId']()).toBe('p-2');
    });
  });

  describe('selectBonusEligibility()', () => {
    it('emits bonusEligibilitySet with projectId and eligibility, closes menu', () => {
      const fixture = create([makeProject()]);
      const emitted: { projectId: string; eligibility: string }[] = [];
      fixture.componentInstance.bonusEligibilitySet.subscribe((v) => emitted.push(v));

      fixture.componentInstance['openMenuProjectId'].set('p-1');
      fixture.componentInstance['selectBonusEligibility']('p-1', 'Client');

      expect(emitted).toHaveLength(1);
      expect(emitted[0]).toEqual({ projectId: 'p-1', eligibility: 'Client' });
      expect(fixture.componentInstance['openMenuProjectId']()).toBeNull();
    });
  });

  describe('onDocumentClick()', () => {
    it('closes the bonus menu when clicking outside a [data-bonus-menu] element', () => {
      const fixture = create([makeProject()]);
      fixture.componentInstance['openMenuProjectId'].set('p-1');

      const outside = document.createElement('div');
      document.body.appendChild(outside);
      const event = new MouseEvent('click');
      Object.defineProperty(event, 'target', { value: outside, writable: false });
      fixture.componentInstance['onDocumentClick'](event);

      expect(fixture.componentInstance['openMenuProjectId']()).toBeNull();
      document.body.removeChild(outside);
    });

    it('keeps menu open when clicking inside a [data-bonus-menu] element', () => {
      const fixture = create([makeProject()]);
      fixture.componentInstance['openMenuProjectId'].set('p-1');

      const inside = document.createElement('div');
      inside.setAttribute('data-bonus-menu', '');
      document.body.appendChild(inside);
      const event = new MouseEvent('click');
      Object.defineProperty(event, 'target', { value: inside, writable: false });
      fixture.componentInstance['onDocumentClick'](event);

      expect(fixture.componentInstance['openMenuProjectId']()).toBe('p-1');
      document.body.removeChild(inside);
    });

    it('closes bonus menu via DOM event dispatch (covers host listener handler)', () => {
      const fixture = create([makeProject()]);
      fixture.componentInstance['openMenuProjectId'].set('p-1');

      const outside = document.createElement('div');
      document.body.appendChild(outside);
      outside.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      fixture.detectChanges();

      expect(fixture.componentInstance['openMenuProjectId']()).toBeNull();
      document.body.removeChild(outside);
    });
  });
});
