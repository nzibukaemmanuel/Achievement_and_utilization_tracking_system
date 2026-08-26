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
      linkProjectsTableRows: signal<Project[]>([]),
      linkProjectsTableLoading: signal(false),
      linkProjectsTableMeta: signal({ totalElements: 0, totalPages: 1, currentPage: 0 }),
      linkProjectsCurrentPage: signal(1),
      linkProjectsPageSize: signal(10),
      linkProjectsTotalPages: signal(1),
      linkProjectsPageRangeEnd: signal(0),
      linkProjectsPageNumbers: signal([1]),
      loadLinkProjectsPage: vi.fn().mockResolvedValue(undefined),
      goToLinkProjectsPage: vi.fn(),
      nextLinkProjectsPage: vi.fn(),
      prevLinkProjectsPage: vi.fn(),
      setLinkProjectsPageSize: vi.fn(),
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
    it('loads the link-projects page with the current type filter', () => {
      mockSonarSvc.linkProjectTypeFilter.set('INTERNAL');
      const fixture = TestBed.createComponent(LinkProjectComponent);
      fixture.detectChanges();
      expect(mockProjectsSvc.loadLinkProjectsPage).toHaveBeenCalledWith('INTERNAL');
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
      mockProjectsSvc.linkProjectsTableRows.set([
        makeProject({ id: 'p-1', name: 'Achievement Tracker', type: 'CLIENT' }),
        makeProject({ id: 'p-2', name: 'Internal Tools', type: 'INTERNAL' }),
      ]);
    });

    it('returns all rows on the current page when there is no search', () => {
      const fixture = TestBed.createComponent(LinkProjectComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).filteredProjects()).toHaveLength(2);
    });

    it('filters by case-insensitive name search over the current page', () => {
      mockSonarSvc.linkProjectSearch.set('achievement');
      const fixture = TestBed.createComponent(LinkProjectComponent);
      fixture.detectChanges();
      const result = asAny(fixture.componentInstance).filteredProjects();
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('p-1');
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
    it('updates the search signal', () => {
      const fixture = TestBed.createComponent(LinkProjectComponent);
      fixture.detectChanges();
      const c = asAny(fixture.componentInstance);

      c.onSearch('query');

      expect(mockSonarSvc.linkProjectSearch()).toBe('query');
    });
  });

  describe('onTypeFilter()', () => {
    it('updates the type filter signal and reloads page 1 server-side', () => {
      const fixture = TestBed.createComponent(LinkProjectComponent);
      fixture.detectChanges();
      const c = asAny(fixture.componentInstance);

      c.onTypeFilter('INTERNAL');

      expect(mockSonarSvc.linkProjectTypeFilter()).toBe('INTERNAL');
      expect(mockProjectsSvc.goToLinkProjectsPage).toHaveBeenCalledWith(1, 'INTERNAL');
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
    it('shows the spinner while projects are loading, keeping the table mounted', () => {
      mockProjectsSvc.linkProjectsTableRows.set([makeProject({ id: 'p-1' })]);
      mockProjectsSvc.linkProjectsTableLoading.set(true);
      const fixture = TestBed.createComponent(LinkProjectComponent);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('auts-spinner')).toBeTruthy();
      expect(fixture.nativeElement.querySelector('auts-table')).toBeTruthy();
    });

    it('shows the table with the radio column marking the selected project', () => {
      mockProjectsSvc.linkProjectsTableRows.set([
        makeProject({ id: 'p-1', name: 'Achievement Tracker' }),
      ]);
      mockSonarSvc.selectedLinkProjectId.set('p-1');
      const fixture = TestBed.createComponent(LinkProjectComponent);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('auts-table')).toBeTruthy();
      expect(fixture.nativeElement.textContent).toContain('Achievement Tracker');
      const radio = fixture.nativeElement.querySelector('input[type="radio"]');
      expect(radio.checked).toBe(true);
    });

    it('clicking a table row selects the corresponding project', () => {
      mockProjectsSvc.linkProjectsTableRows.set([
        makeProject({ id: 'p-1', name: 'Achievement Tracker' }),
      ]);
      const fixture = TestBed.createComponent(LinkProjectComponent);
      fixture.detectChanges();

      const row = fixture.nativeElement.querySelector('tbody tr');
      row.dispatchEvent(new Event('click', { bubbles: true }));
      fixture.detectChanges();

      expect(mockSonarSvc.selectedLinkProjectId()).toBe('p-1');
    });
  });
});
