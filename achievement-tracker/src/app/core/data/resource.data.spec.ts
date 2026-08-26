import { formatDate } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { SonarProjectsService } from '@core/services/resources/sonar-projects.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { SonarProject } from '@core/types/sonar-project.types';
import {
  RESOURCE_PAGE_TABS,
  BONUS_ELIGIBILITY_FROM_BACKEND,
  BONUS_ELIGIBILITY_TO_BACKEND,
  BONUS_ELIGIBILITY_OPTIONS,
  PROJECT_TYPE_FILTER_OPTIONS,
  PROJECT_TYPE_LABELS,
  POSITION_FILTER_OPTIONS,
  SONAR_LINKED_FILTER_OPTIONS,
  SONAR_PROJECT_COLUMNS,
  SENIORITY_LEVEL_FROM_BACKEND,
  CLOCK_IT_PROJECT_FILTER_OPTIONS,
  INTERNAL_BONUS_ELIGIBILITY_OPTIONS,
} from './resource.data';

describe('resource.data', () => {
  // ── RESOURCE_PAGE_TABS ────────────────────────────────────────────────────────

  describe('RESOURCE_PAGE_TABS', () => {
    it('has 4 tabs', () => {
      expect(RESOURCE_PAGE_TABS).toHaveLength(4);
    });

    it('first tab is projects', () => {
      expect(RESOURCE_PAGE_TABS[0]).toEqual({ id: 'projects', label: 'Projects' });
    });

    it('second tab is clock-it', () => {
      expect(RESOURCE_PAGE_TABS[1]).toEqual({ id: 'clock-it', label: 'Clock-IT Data' });
    });

    it('third tab is employees', () => {
      expect(RESOURCE_PAGE_TABS[2]).toEqual({ id: 'employees', label: 'Employees' });
    });

    it('fourth tab is sonar-projects', () => {
      expect(RESOURCE_PAGE_TABS[3]).toEqual({ id: 'sonar-projects', label: 'Sonar Projects' });
    });
  });

  // ── BONUS_ELIGIBILITY_FROM_BACKEND ────────────────────────────────────────────

  describe('BONUS_ELIGIBILITY_FROM_BACKEND', () => {
    it('maps CLIENT to Client', () => {
      expect(BONUS_ELIGIBILITY_FROM_BACKEND['CLIENT']).toBe('Client');
    });

    it('maps INTERNAL_APPROVED to Internal Approved', () => {
      expect(BONUS_ELIGIBILITY_FROM_BACKEND['INTERNAL_APPROVED']).toBe('Internal Approved');
    });

    it('maps CLIENT_NON_BILLABLE to Client Non-Billable', () => {
      expect(BONUS_ELIGIBILITY_FROM_BACKEND['CLIENT_NON_BILLABLE']).toBe('Client Non-Billable');
    });

    it('has exactly 3 entries', () => {
      expect(Object.keys(BONUS_ELIGIBILITY_FROM_BACKEND)).toHaveLength(3);
    });
  });

  // ── BONUS_ELIGIBILITY_TO_BACKEND ──────────────────────────────────────────────

  describe('BONUS_ELIGIBILITY_TO_BACKEND', () => {
    it('maps Client to CLIENT', () => {
      expect(BONUS_ELIGIBILITY_TO_BACKEND['Client']).toBe('CLIENT');
    });

    it('maps Internal Approved to INTERNAL_APPROVED', () => {
      expect(BONUS_ELIGIBILITY_TO_BACKEND['Internal Approved']).toBe('INTERNAL_APPROVED');
    });

    it('maps Client Non-Billable to CLIENT_NON_BILLABLE', () => {
      expect(BONUS_ELIGIBILITY_TO_BACKEND['Client Non-Billable']).toBe('CLIENT_NON_BILLABLE');
    });

    it('round-trips correctly from frontend to backend and back', () => {
      const frontend = 'Internal Approved' as const;
      const backend = BONUS_ELIGIBILITY_TO_BACKEND[frontend];
      expect(BONUS_ELIGIBILITY_FROM_BACKEND[backend]).toBe(frontend);
    });

    it('has exactly 3 entries', () => {
      expect(Object.keys(BONUS_ELIGIBILITY_TO_BACKEND)).toHaveLength(3);
    });
  });

  // ── PROJECT_TYPE_FILTER_OPTIONS ───────────────────────────────────────────────

  describe('PROJECT_TYPE_FILTER_OPTIONS', () => {
    it('has 3 options', () => {
      expect(PROJECT_TYPE_FILTER_OPTIONS).toHaveLength(3);
    });

    it('first option is the "All Types" catch-all with empty value', () => {
      expect(PROJECT_TYPE_FILTER_OPTIONS[0]).toEqual({ value: '', label: 'All Types' });
    });

    it('contains an External option labeled Client', () => {
      expect(PROJECT_TYPE_FILTER_OPTIONS).toContainEqual({ value: 'External', label: 'Client' });
    });

    it('contains an Internal option', () => {
      expect(PROJECT_TYPE_FILTER_OPTIONS).toContainEqual({
        value: 'Internal',
        label: 'Internal',
      });
    });
  });

  // ── PROJECT_TYPE_LABELS ────────────────────────────────────────────────────────

  describe('PROJECT_TYPE_LABELS', () => {
    it('maps the backend External type to the Client display label', () => {
      expect(PROJECT_TYPE_LABELS['External']).toBe('Client');
    });

    it('maps the backend Internal type to the Internal display label', () => {
      expect(PROJECT_TYPE_LABELS['Internal']).toBe('Internal');
    });
  });

  // ── POSITION_FILTER_OPTIONS ───────────────────────────────────────────────────

  describe('POSITION_FILTER_OPTIONS', () => {
    it('has 6 options (All + 5 seniority levels)', () => {
      expect(POSITION_FILTER_OPTIONS).toHaveLength(6);
    });

    it('first option is the "All positions" catch-all with empty value', () => {
      expect(POSITION_FILTER_OPTIONS[0]).toEqual({ value: '', label: 'All positions' });
    });

    it('contains Expert option', () => {
      expect(POSITION_FILTER_OPTIONS).toContainEqual({ value: 'Expert', label: 'Expert' });
    });

    it('contains Senior Associate option', () => {
      expect(POSITION_FILTER_OPTIONS).toContainEqual({
        value: 'Senior Associate',
        label: 'Senior Associate',
      });
    });

    it('contains Principal option', () => {
      expect(POSITION_FILTER_OPTIONS).toContainEqual({
        value: 'Principal',
        label: 'Principal',
      });
    });

    it('contains Junior Associate option', () => {
      expect(POSITION_FILTER_OPTIONS).toContainEqual({
        value: 'Junior Associate',
        label: 'Junior Associate',
      });
    });

    it('all options have non-empty label', () => {
      for (const option of POSITION_FILTER_OPTIONS) {
        expect(option.label).toBeTruthy();
      }
    });
  });

  // ── BONUS_ELIGIBILITY_OPTIONS ─────────────────────────────────────────────────

  describe('BONUS_ELIGIBILITY_OPTIONS', () => {
    it('has 2 entries', () => {
      expect(BONUS_ELIGIBILITY_OPTIONS).toHaveLength(2);
    });

    it('contains Client', () => {
      expect(BONUS_ELIGIBILITY_OPTIONS).toContain('Client');
    });

    it('contains Internal Approved', () => {
      expect(INTERNAL_BONUS_ELIGIBILITY_OPTIONS).toContain('Internal Approved');
    });

    it('contains Client Non-Billable', () => {
      expect(BONUS_ELIGIBILITY_OPTIONS).toContain('Client Non-Billable');
    });
  });

  // ── SONAR_LINKED_FILTER_OPTIONS ───────────────────────────────────────────────

  describe('SONAR_LINKED_FILTER_OPTIONS', () => {
    it('has 3 options', () => {
      expect(SONAR_LINKED_FILTER_OPTIONS).toHaveLength(3);
    });

    it('first option is the catch-all with empty value', () => {
      expect(SONAR_LINKED_FILTER_OPTIONS[0]).toEqual({ value: '', label: 'All' });
    });

    it('contains a Linked option', () => {
      expect(SONAR_LINKED_FILTER_OPTIONS).toContainEqual({ value: 'linked', label: 'Linked' });
    });

    it('contains an Unlinked option', () => {
      expect(SONAR_LINKED_FILTER_OPTIONS).toContainEqual({
        value: 'unlinked',
        label: 'Unlinked',
      });
    });
  });

  // ── SONAR_PROJECT_COLUMNS ─────────────────────────────────────────────────────

  describe('SONAR_PROJECT_COLUMNS', () => {
    it('has 2 columns', () => {
      expect(SONAR_PROJECT_COLUMNS).toHaveLength(2);
    });

    it('first column header is "Sonar Project"', () => {
      expect(SONAR_PROJECT_COLUMNS[0].header).toBe('Sonar Project');
    });

    it('first column cell converts the sonar project name to title case', () => {
      const sp = {
        id: 'sp-1',
        name: 'my-sonar-project',
        sonarKey: '',
        sonarUrl: null,
        visibility: 'Public',
        lastSyncedAt: null,
        linkedProjectId: null,
        linkedProjectName: null,
      };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      expect((SONAR_PROJECT_COLUMNS[0] as any).cell(sp)).toBe('My Sonar Project');
    });

    it('second column header is "Project"', () => {
      expect(SONAR_PROJECT_COLUMNS[1].header).toBe('Project');
    });

    it('second column cell returns linkedProjectName when set', () => {
      const sp = {
        id: 'sp-1',
        name: 'x',
        sonarKey: '',
        sonarUrl: null,
        visibility: 'Public',
        lastSyncedAt: null,
        linkedProjectId: 'p-1',
        linkedProjectName: 'Alpha',
      };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      expect((SONAR_PROJECT_COLUMNS[1] as any).cell(sp)).toBe('Alpha');
    });

    it('second column cell returns "-" when linkedProjectName is null', () => {
      const sp = {
        id: 'sp-1',
        name: 'x',
        sonarKey: '',
        sonarUrl: null,
        visibility: 'Public',
        lastSyncedAt: null,
        linkedProjectId: null,
        linkedProjectName: null,
      };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      expect((SONAR_PROJECT_COLUMNS[1] as any).cell(sp)).toBe('-');
    });
  });

  // ── SENIORITY_LEVEL_FROM_BACKEND ──────────────────────────────────────────────

  describe('SENIORITY_LEVEL_FROM_BACKEND', () => {
    it('maps EX to Expert', () => {
      expect(SENIORITY_LEVEL_FROM_BACKEND['EX']).toBe('Expert');
    });

    it('maps SA to Senior Associate', () => {
      expect(SENIORITY_LEVEL_FROM_BACKEND['SA']).toBe('Senior Associate');
    });

    it('maps PR to Principal', () => {
      expect(SENIORITY_LEVEL_FROM_BACKEND['PR']).toBe('Principal');
    });

    it('maps JA to Junior Associate', () => {
      expect(SENIORITY_LEVEL_FROM_BACKEND['JA']).toBe('Junior Associate');
    });

    it('maps AS to Associate', () => {
      expect(SENIORITY_LEVEL_FROM_BACKEND['AS']).toBe('Associate');
    });

    it('maps Ex (lowercase) to Expert', () => {
      expect(SENIORITY_LEVEL_FROM_BACKEND['Ex']).toBe('Expert');
    });

    it('has exactly 11 entries', () => {
      expect(Object.keys(SENIORITY_LEVEL_FROM_BACKEND)).toHaveLength(11);
    });
  });

  // ── CLOCK_IT_PROJECT_FILTER_OPTIONS ───────────────────────────────────────────

  describe('CLOCK_IT_PROJECT_FILTER_OPTIONS', () => {
    it('has at least 1 option', () => {
      expect(CLOCK_IT_PROJECT_FILTER_OPTIONS.length).toBeGreaterThanOrEqual(1);
    });

    it('first option is the catch-all with empty value', () => {
      expect(CLOCK_IT_PROJECT_FILTER_OPTIONS[0]).toEqual({ value: '', label: 'All projects' });
    });
  });
});

// ── SonarProjectsService ──────────────────────────────────────────────────────

const makeGqlProject = (overrides = {}) => ({
  id: 'sp-1',
  sonarKey: 'key-1',
  name: 'My Project',
  sonarUrl: null,
  qualifier: null,
  visibility: 'Public',
  lastSyncedAt: '2024-01-01',
  project: null,
  ...overrides,
});

const makeSonarProject = (overrides: Partial<SonarProject> = {}): SonarProject => ({
  id: 'sp-1',
  name: 'My Project',
  sonarKey: 'key-1',
  sonarUrl: null,
  visibility: 'Public',
  lastSyncedAt: '2024-01-01',
  linkedProjectId: null,
  linkedProjectName: null,
  ...overrides,
});

describe('SonarProjectsService', () => {
  let svc: SonarProjectsService;
  let mockApollo: { query: ReturnType<typeof vi.fn>; mutate: ReturnType<typeof vi.fn> };
  let mockToast: { error: ReturnType<typeof vi.fn>; success: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockApollo = {
      query: vi.fn().mockReturnValue(of({ data: { sonarProjects: { content: [] } } })),
      mutate: vi.fn().mockReturnValue(of({ data: null })),
    };
    mockToast = { error: vi.fn(), success: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        SonarProjectsService,
        { provide: Apollo, useValue: mockApollo },
        { provide: ToastService, useValue: mockToast },
      ],
    });
    svc = TestBed.inject(SonarProjectsService);
  });

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  // ── Signal state ────────────────────────────────────────────────────────────

  it('searchQuery starts empty', () => {
    expect(svc.searchQuery()).toBe('');
  });

  it('onSearch updates searchQuery', () => {
    svc.onSearch('test');
    expect(svc.searchQuery()).toBe('test');
  });

  it('onProjectFilter updates projectFilter and resets currentPage', async () => {
    await svc.onProjectFilter('p-1');
    expect(svc.projectFilter()).toBe('p-1');
    expect(svc.currentPage()).toBe(1);
  });

  it('onLinkedFilter updates linkedFilter and resets currentPage', async () => {
    await svc.onLinkedFilter('linked');
    expect(svc.linkedFilter()).toBe('linked');
    expect(svc.currentPage()).toBe(1);
  });

  it('startLinking sets isLinking and clears other link state', () => {
    svc.startLinking();
    expect(svc.isLinking()).toBe(true);
    expect(svc.selectedLinkProjectId()).toBeNull();
    expect(svc.linkProjectSearch()).toBe('');
    expect(svc.linkProjectTypeFilter()).toBe('');
  });

  it('cancelLinking clears all linking state', () => {
    svc.startLinking();
    svc.selectedSonarProjectIds.set(['sp-1']);
    svc.cancelLinking();
    expect(svc.isLinking()).toBe(false);
    expect(svc.selectedSonarProjectIds()).toEqual([]);
    expect(svc.selectedLinkProjectId()).toBeNull();
  });

  it('goToPage sets currentPage', async () => {
    await svc.goToPage(2);
    expect(svc.currentPage()).toBe(2);
  });

  // ── tableRows computed ───────────────────────────────────────────────

  describe('tableRows()', () => {
    it('returns all projects when no filters are applied', async () => {
      mockApollo.query.mockReturnValue(
        of({ data: { sonarProjects: { content: [makeGqlProject()] } } }),
      );
      await svc.load();
      expect(svc.tableRows()).toHaveLength(1);
    });

    it('filters by search query server-side', async () => {
      mockApollo.query
        .mockReturnValueOnce(
          of({ data: { sonarProjects: { content: [makeGqlProject({ name: 'Alpha Project' })] } } }),
        )
        .mockReturnValueOnce(of({ data: { sonarProjects: { content: [] } } }))
        .mockReturnValueOnce(of({ data: { sonarProjects: { content: [] } } }))
        .mockReturnValueOnce(
          of({ data: { sonarProjects: { content: [makeGqlProject({ name: 'Alpha Project' })] } } }),
        );
      await svc.load();
      await svc.onSearchSubmit('beta');
      expect(svc.tableRows()).toHaveLength(0);
      await svc.onSearchSubmit('alpha');
      expect(svc.tableRows()).toHaveLength(1);
    });

    it('filters by linked project id', async () => {
      mockApollo.query
        .mockReturnValueOnce(
          of({
            data: {
              sonarProjects: {
                content: [
                  makeGqlProject({ id: 'sp-1', project: { id: 'proj-1', name: 'Proj A' } }),
                  makeGqlProject({ id: 'sp-2' }),
                ],
              },
            },
          }),
        )
        .mockReturnValueOnce(
          of({
            data: {
              sonarProjects: {
                content: [
                  makeGqlProject({ id: 'sp-1', project: { id: 'proj-1', name: 'Proj A' } }),
                  makeGqlProject({ id: 'sp-2' }),
                ],
              },
            },
          }),
        )
        .mockReturnValueOnce(
          of({
            data: {
              sonarProjects: {
                content: [
                  makeGqlProject({ id: 'sp-1', project: { id: 'proj-1', name: 'Proj A' } }),
                ],
              },
            },
          }),
        );
      await svc.load();
      await svc.onProjectFilter('proj-1');
      expect(svc.tableRows()).toHaveLength(1);
      expect(svc.tableRows()[0].id).toBe('sp-1');
    });

    it('filters to linked projects only', async () => {
      mockApollo.query
        .mockReturnValueOnce(
          of({
            data: {
              sonarProjects: {
                content: [
                  makeGqlProject({ id: 'sp-1', project: { id: 'proj-1', name: 'Proj A' } }),
                  makeGqlProject({ id: 'sp-2' }),
                ],
              },
            },
          }),
        )
        .mockReturnValueOnce(
          of({
            data: {
              sonarProjects: {
                content: [
                  makeGqlProject({ id: 'sp-1', project: { id: 'proj-1', name: 'Proj A' } }),
                  makeGqlProject({ id: 'sp-2' }),
                ],
              },
            },
          }),
        )
        .mockReturnValueOnce(
          of({
            data: {
              sonarProjects: {
                content: [
                  makeGqlProject({ id: 'sp-1', project: { id: 'proj-1', name: 'Proj A' } }),
                ],
              },
            },
          }),
        );
      await svc.load();
      await svc.onLinkedFilter('linked');
      expect(svc.tableRows()).toHaveLength(1);
      expect(svc.tableRows()[0].id).toBe('sp-1');
    });

    it('filters to unlinked projects only', async () => {
      mockApollo.query
        .mockReturnValueOnce(
          of({
            data: {
              sonarProjects: {
                content: [
                  makeGqlProject({ id: 'sp-1', project: { id: 'proj-1', name: 'Proj A' } }),
                  makeGqlProject({ id: 'sp-2' }),
                ],
              },
            },
          }),
        )
        .mockReturnValueOnce(
          of({
            data: {
              sonarProjects: {
                content: [
                  makeGqlProject({ id: 'sp-1', project: { id: 'proj-1', name: 'Proj A' } }),
                  makeGqlProject({ id: 'sp-2' }),
                ],
              },
            },
          }),
        )
        .mockReturnValueOnce(
          of({ data: { sonarProjects: { content: [makeGqlProject({ id: 'sp-2' })] } } }),
        );
      await svc.load();
      await svc.onLinkedFilter('unlinked');
      expect(svc.tableRows()).toHaveLength(1);
      expect(svc.tableRows()[0].id).toBe('sp-2');
    });
  });

  // ── load() ──────────────────────────────────────────────────────────────────

  describe('load()', () => {
    it('populates sonar projects from response', async () => {
      mockApollo.query.mockReturnValue(
        of({ data: { sonarProjects: { content: [makeGqlProject()] } } }),
      );
      await svc.load();
      expect(svc.tableRows()).toHaveLength(1);
    });

    it('maps linked project fields correctly', async () => {
      mockApollo.query.mockReturnValue(
        of({
          data: {
            sonarProjects: {
              content: [makeGqlProject({ project: { id: 'p-1', name: 'Proj A' } })],
            },
          },
        }),
      );
      await svc.load();
      expect(svc.tableRows()[0].linkedProjectId).toBe('p-1');
      expect(svc.tableRows()[0].linkedProjectName).toBe('Proj A');
    });

    it('sets lastSyncedDate from the first project', async () => {
      const lastSyncedAt = '2025-01-15';
      mockApollo.query.mockReturnValue(
        of({
          data: {
            sonarProjects: { content: [makeGqlProject({ lastSyncedAt })] },
          },
        }),
      );
      await svc.load();
      expect(svc.lastSyncedDate()).toBe(formatDate(lastSyncedAt, 'd MMM y', 'en-GB'));
    });

    it('maps null project to null linked fields', async () => {
      mockApollo.query.mockReturnValue(
        of({ data: { sonarProjects: { content: [makeGqlProject({ project: null })] } } }),
      );
      await svc.load();
      expect(svc.tableRows()[0].linkedProjectId).toBeNull();
      expect(svc.tableRows()[0].linkedProjectName).toBeNull();
    });

    it('does nothing when response data is null', async () => {
      mockApollo.query.mockReturnValue(of({ data: null }));
      await svc.load();
      expect(svc.tableRows()).toHaveLength(0);
    });
  });

  // ── linkProject() ────────────────────────────────────────────────────────────

  describe('linkProject()', () => {
    it('updates the linked project in the list and shows success toast', async () => {
      mockApollo.query.mockReturnValue(
        of({ data: { sonarProjects: { content: [makeGqlProject()] } } }),
      );
      await svc.load();
      mockApollo.mutate.mockReturnValue(
        of({
          data: { linkSonarProject: [makeGqlProject({ project: { id: 'p-1', name: 'Proj A' } })] },
        }),
      );
      await svc.linkProject(['sp-1'], 'p-1');
      expect(svc.tableRows()[0].linkedProjectId).toBe('p-1');
      expect(mockToast.success).toHaveBeenCalledWith('Project linked successfully.');
    });
  });

  // ── unlinkProject() ──────────────────────────────────────────────────────────

  describe('unlinkProject()', () => {
    it('clears the linked project from the list', async () => {
      mockApollo.query.mockReturnValue(
        of({
          data: {
            sonarProjects: {
              content: [makeGqlProject({ project: { id: 'p-1', name: 'Proj A' } })],
            },
          },
        }),
      );
      await svc.load();
      mockApollo.mutate.mockReturnValue(
        of({ data: { unlinkSonarProject: makeGqlProject({ project: null }) } }),
      );
      await svc.unlinkProject('sp-1');
      expect(svc.tableRows()[0].linkedProjectId).toBeNull();
    });
  });

  // ── confirmLinking() ─────────────────────────────────────────────────────────

  describe('confirmLinking()', () => {
    it('does nothing when no linking project is set', async () => {
      await svc.confirmLinking();
      expect(mockApollo.mutate).not.toHaveBeenCalled();
    });

    it('does nothing when no project id is selected', async () => {
      svc.startLinking();
      svc.selectedSonarProjectIds.set(['sp-1']);
      await svc.confirmLinking();
      expect(mockApollo.mutate).not.toHaveBeenCalled();
    });

    it('calls linkProject and cancels linking when both are set', async () => {
      svc.startLinking();
      svc.selectedSonarProjectIds.set([makeSonarProject().id]);
      svc.selectedLinkProjectId.set('p-1');
      mockApollo.mutate.mockReturnValue(
        of({ data: { linkSonarProject: [makeGqlProject({ project: { id: 'p-1', name: 'P' } })] } }),
      );
      await svc.confirmLinking();
      expect(svc.isLinking()).toBe(false);
    });
  });

  // ── sync() ───────────────────────────────────────────────────────────────────

  describe('sync()', () => {
    it('calls the sync mutation and reloads, then shows success toast', async () => {
      mockApollo.mutate.mockReturnValue(
        of({ data: { triggerSonarProjectSync: { message: 'ok' } } }),
      );
      await svc.sync();
      expect(mockApollo.mutate).toHaveBeenCalled();
      expect(mockApollo.query).toHaveBeenCalled();
      expect(mockToast.success).toHaveBeenCalledWith('Sonar Projects synced successfully.');
    });
  });

  // ── linkedProjectOptions() ───────────────────────────────────────────────────

  describe('linkedProjectOptions()', () => {
    it('contains only the all-projects option when nothing is linked', async () => {
      await svc.load();
      expect(svc.linkedProjectOptions()).toHaveLength(1);
      expect(svc.linkedProjectOptions()[0].value).toBe('');
    });

    it('adds unique linked project options without duplicates', async () => {
      mockApollo.query.mockReturnValue(
        of({
          data: {
            sonarProjects: {
              content: [
                makeGqlProject({ id: 'sp-1', project: { id: 'p-1', name: 'Proj A' } }),
                makeGqlProject({ id: 'sp-2', project: { id: 'p-1', name: 'Proj A' } }),
              ],
            },
          },
        }),
      );
      await svc.load();
      expect(svc.linkedProjectOptions()).toHaveLength(2);
    });
  });
});
