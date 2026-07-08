import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { LinkProjectComponent } from './link-project.component';
import { SonarProjectsService } from '@core/services/resources/sonar-projects.service';
import { ProjectsService } from '@core/services/resources/projects.service';
import type { Project } from '@core/types/project.types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const asAny = (x: unknown) => x as any;

const makeProject = (overrides: Partial<Project> = {}): Project => ({
  id: 'p-1',
  name: 'Project Alpha',
  type: 'CLIENT',
  bonusEligibility: 'Client',
  status: 'Active',
  ...overrides,
});

describe('LinkProjectComponent', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let mockSonarSvc: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let mockProjectsSvc: any;

  beforeEach(() => {
    mockSonarSvc = {
      selectedSonarProjectIds: signal<string[]>([]),
      linkProjectSearch: signal(''),
      linkProjectTypeFilter: signal(''),
      selectedLinkProjectId: signal<string | null>(null),
    };
    mockProjectsSvc = {
      projects: signal<Project[]>([]),
      loading: signal(false),
      load: vi.fn().mockResolvedValue(undefined),
    };

    TestBed.configureTestingModule({
      imports: [LinkProjectComponent],
      providers: [
        { provide: SonarProjectsService, useValue: mockSonarSvc },
        { provide: ProjectsService, useValue: mockProjectsSvc },
      ],
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('creates the component', () => {
    const fixture = TestBed.createComponent(LinkProjectComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  describe('ngOnInit()', () => {
    it('loads projects when the store is empty', () => {
      const fixture = TestBed.createComponent(LinkProjectComponent);
      fixture.detectChanges();
      expect(mockProjectsSvc.load).toHaveBeenCalled();
    });

    it('does not reload projects when already populated', () => {
      mockProjectsSvc.projects.set([makeProject()]);
      const fixture = TestBed.createComponent(LinkProjectComponent);
      fixture.detectChanges();
      expect(mockProjectsSvc.load).not.toHaveBeenCalled();
    });
  });

  describe('tableTitle', () => {
    it('is singular when exactly one sonar project is selected', () => {
      mockSonarSvc.selectedSonarProjectIds.set(['sp-1']);
      const fixture = TestBed.createComponent(LinkProjectComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).tableTitle()).toBe('Link 1 Sonar Project');
    });

    it('is plural when zero or multiple sonar projects are selected', () => {
      mockSonarSvc.selectedSonarProjectIds.set([]);
      const fixture = TestBed.createComponent(LinkProjectComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).tableTitle()).toBe('Link 0 Sonar Projects');

      mockSonarSvc.selectedSonarProjectIds.set(['sp-1', 'sp-2']);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).tableTitle()).toBe('Link 2 Sonar Projects');
    });
  });

  describe('filteredProjects', () => {
    beforeEach(() => {
      mockProjectsSvc.projects.set([
        makeProject({ id: 'p-1', name: 'Achievement Tracker', type: 'CLIENT' }),
        makeProject({ id: 'p-2', name: 'Internal Tools', type: 'INTERNAL' }),
      ]);
    });

    it('returns all projects when there is no search or type filter', () => {
      const fixture = TestBed.createComponent(LinkProjectComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).filteredProjects()).toHaveLength(2);
    });

    it('filters by case-insensitive name search', () => {
      mockSonarSvc.linkProjectSearch.set('achievement');
      const fixture = TestBed.createComponent(LinkProjectComponent);
      fixture.detectChanges();
      const result = asAny(fixture.componentInstance).filteredProjects();
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('p-1');
    });

    it('filters by project type', () => {
      mockSonarSvc.linkProjectTypeFilter.set('INTERNAL');
      const fixture = TestBed.createComponent(LinkProjectComponent);
      fixture.detectChanges();
      const result = asAny(fixture.componentInstance).filteredProjects();
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('p-2');
    });

    it('combines search and type filters', () => {
      mockSonarSvc.linkProjectSearch.set('internal');
      mockSonarSvc.linkProjectTypeFilter.set('INTERNAL');
      const fixture = TestBed.createComponent(LinkProjectComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).filteredProjects()).toHaveLength(1);

      mockSonarSvc.linkProjectTypeFilter.set('CLIENT');
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).filteredProjects()).toHaveLength(0);
    });
  });

  describe('columns()', () => {
    it('builds a radio, name, and type column', () => {
      const fixture = TestBed.createComponent(LinkProjectComponent);
      fixture.detectChanges();
      const columns = asAny(fixture.componentInstance).columns();
      expect(columns).toHaveLength(3);
      expect(columns[0].kind).toBe('template');
      expect(columns[1].header).toBe('Project Name');
      expect(columns[2].header).toBe('Project Type');
    });

    it('falls back to an em dash when a project has no type', () => {
      const fixture = TestBed.createComponent(LinkProjectComponent);
      fixture.detectChanges();
      const columns = asAny(fixture.componentInstance).columns();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const typeColumn = columns[2] as any;
      expect(typeColumn.cell(makeProject({ type: null }))).toBe('—');
      expect(typeColumn.cell(makeProject({ type: 'CLIENT' }))).toBe('CLIENT');
    });
  });

  describe('onSearch()', () => {
    it('updates the search signal and resets pagination', () => {
      const fixture = TestBed.createComponent(LinkProjectComponent);
      fixture.detectChanges();
      const c = asAny(fixture.componentInstance);
      const resetSpy = vi.spyOn(c.pagination, 'reset');

      c.onSearch('query');

      expect(mockSonarSvc.linkProjectSearch()).toBe('query');
      expect(resetSpy).toHaveBeenCalled();
    });
  });

  describe('onTypeFilter()', () => {
    it('updates the type filter signal and resets pagination', () => {
      const fixture = TestBed.createComponent(LinkProjectComponent);
      fixture.detectChanges();
      const c = asAny(fixture.componentInstance);
      const resetSpy = vi.spyOn(c.pagination, 'reset');

      c.onTypeFilter('INTERNAL');

      expect(mockSonarSvc.linkProjectTypeFilter()).toBe('INTERNAL');
      expect(resetSpy).toHaveBeenCalled();
    });
  });

  describe('onRowClick()', () => {
    it('sets the selected link project id', () => {
      const fixture = TestBed.createComponent(LinkProjectComponent);
      fixture.detectChanges();
      asAny(fixture.componentInstance).onRowClick(makeProject({ id: 'p-9' }));
      expect(mockSonarSvc.selectedLinkProjectId()).toBe('p-9');
    });
  });

  describe('rendered template', () => {
    it('shows the spinner while projects are loading', () => {
      mockProjectsSvc.loading.set(true);
      const fixture = TestBed.createComponent(LinkProjectComponent);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('auts-spinner')).toBeTruthy();
      expect(fixture.nativeElement.querySelector('auts-table')).toBeNull();
    });

    it('shows the table with the radio column marking the selected project', () => {
      mockProjectsSvc.projects.set([makeProject({ id: 'p-1', name: 'Achievement Tracker' })]);
      mockSonarSvc.selectedLinkProjectId.set('p-1');
      const fixture = TestBed.createComponent(LinkProjectComponent);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('auts-table')).toBeTruthy();
      expect(fixture.nativeElement.textContent).toContain('Achievement Tracker');
      const radio = fixture.nativeElement.querySelector('input[type="radio"]');
      expect(radio.checked).toBe(true);
    });

    it('clicking a table row selects the corresponding project', () => {
      mockProjectsSvc.projects.set([makeProject({ id: 'p-1', name: 'Achievement Tracker' })]);
      const fixture = TestBed.createComponent(LinkProjectComponent);
      fixture.detectChanges();

      const row = fixture.nativeElement.querySelector('tbody tr');
      row.dispatchEvent(new Event('click', { bubbles: true }));
      fixture.detectChanges();

      expect(mockSonarSvc.selectedLinkProjectId()).toBe('p-1');
    });
  });
});
