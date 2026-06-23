import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { vi } from 'vitest';
import { SonarProjectsTabComponent } from './sonar-projects-tab.component';
import { SonarProjectsService } from '@core/services/resources/sonar-projects.service';
import { UserService } from '@core/services/user/user.service';
import type { SonarProject } from '@core/types/sonar-project.types';

const MOCK_PROJECT: SonarProject = {
  id: 'sp-1',
  name: 'Sonar Project 1',
  sonarKey: 'key-1',
  sonarUrl: 'https://sonar.example.com/sp-1',
  visibility: 'Public',
  lastSyncedAt: null,
  linkedProjectId: null,
  linkedProjectName: null,
};

describe('SonarProjectsTabComponent', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let mockSvc: any;

  beforeEach(() => {
    mockSvc = {
      loading: signal(false),
      filteredProjects: signal<SonarProject[]>([]),
      linkingProject: signal<SonarProject | null>(null),
      linkedProjectOptions: signal([]),
      searchQuery: signal(''),
      projectFilter: signal(''),
      linkedFilter: signal(''),
      linkProjectSearch: signal(''),
      selectedLinkProjectId: signal<string | null>(null),
      linkProjectTypeFilter: signal(''),
      lastSyncedDate: signal(''),
      pagination: {
        currentPage: signal(1).asReadonly(),
        totalPages: signal(1),
        paginatedItems: signal([]),
        pageRangeStart: signal(1),
        pageRangeEnd: signal(0),
        pageNumbers: signal([1]),
        goTo: vi.fn(),
        next: vi.fn(),
        prev: vi.fn(),
        reset: vi.fn(),
      },
      startLinking: vi.fn(),
      cancelLinking: vi.fn(),
      confirmLinking: vi.fn().mockResolvedValue(undefined),
      unlinkProject: vi.fn().mockResolvedValue(undefined),
      onSearch: vi.fn(),
      onSearchSubmit: vi.fn().mockResolvedValue(undefined),
      onProjectFilter: vi.fn().mockResolvedValue(undefined),
      onLinkedFilter: vi.fn().mockResolvedValue(undefined),
      navigateToPage: vi.fn(),
      getPageButtonClasses: vi.fn().mockReturnValue(''),
    };

    TestBed.configureTestingModule({
      imports: [SonarProjectsTabComponent],
      providers: [
        { provide: SonarProjectsService, useValue: mockSvc },
        { provide: UserService, useValue: { role: signal('ADMIN') } },
      ],
    });
  });

  afterEach(() => vi.clearAllMocks());

  it('creates successfully', () => {
    const fixture = TestBed.createComponent(SonarProjectsTabComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  describe('onMenuToggle', () => {
    it('sets openMenuId to the given id when it is currently null', () => {
      const fixture = TestBed.createComponent(SonarProjectsTabComponent);
      const comp = fixture.componentInstance;
      comp['onMenuToggle']('sp-1');
      expect(comp['openMenuId']()).toBe('sp-1');
    });

    it('resets openMenuId to null when toggling the same id', () => {
      const fixture = TestBed.createComponent(SonarProjectsTabComponent);
      const comp = fixture.componentInstance;
      comp['onMenuToggle']('sp-1');
      comp['onMenuToggle']('sp-1');
      expect(comp['openMenuId']()).toBeNull();
    });

    it('switches to a different id', () => {
      const fixture = TestBed.createComponent(SonarProjectsTabComponent);
      const comp = fixture.componentInstance;
      comp['onMenuToggle']('sp-1');
      comp['onMenuToggle']('sp-2');
      expect(comp['openMenuId']()).toBe('sp-2');
    });
  });

  describe('onMenuClose', () => {
    it('sets openMenuId to null', () => {
      const fixture = TestBed.createComponent(SonarProjectsTabComponent);
      const comp = fixture.componentInstance;
      comp['onMenuToggle']('sp-1');
      comp['onMenuClose']();
      expect(comp['openMenuId']()).toBeNull();
    });
  });

  describe('rowActions', () => {
    it('has exactly 3 actions', () => {
      const fixture = TestBed.createComponent(SonarProjectsTabComponent);
      expect(fixture.componentInstance['rowActions']()).toHaveLength(3);
    });

    describe('"Link project" action', () => {
      it('show returns true when the project is not linked', () => {
        const fixture = TestBed.createComponent(SonarProjectsTabComponent);
        const action = fixture.componentInstance['rowActions']().find(
          (a) => a.label === 'Link project',
        )!;
        expect(action.show!(MOCK_PROJECT)).toBe(true);
      });

      it('show returns false when the project is already linked', () => {
        const fixture = TestBed.createComponent(SonarProjectsTabComponent);
        const action = fixture.componentInstance['rowActions']().find(
          (a) => a.label === 'Link project',
        )!;
        expect(action.show!({ ...MOCK_PROJECT, linkedProjectId: 'proj-1' })).toBe(false);
      });

      it('handler calls svc.startLinking with the project', () => {
        const fixture = TestBed.createComponent(SonarProjectsTabComponent);
        const action = fixture.componentInstance['rowActions']().find(
          (a) => a.label === 'Link project',
        )!;
        action.handler(MOCK_PROJECT);
        expect(mockSvc.startLinking).toHaveBeenCalledWith(MOCK_PROJECT);
      });
    });

    describe('"Unlink project" action', () => {
      it('show returns true when the project is linked', () => {
        const fixture = TestBed.createComponent(SonarProjectsTabComponent);
        const action = fixture.componentInstance['rowActions']().find(
          (a) => a.label === 'Unlink project',
        )!;
        expect(action.show!({ ...MOCK_PROJECT, linkedProjectId: 'proj-1' })).toBe(true);
      });

      it('show returns false when the project is not linked', () => {
        const fixture = TestBed.createComponent(SonarProjectsTabComponent);
        const action = fixture.componentInstance['rowActions']().find(
          (a) => a.label === 'Unlink project',
        )!;
        expect(action.show!(MOCK_PROJECT)).toBe(false);
      });

      it('handler calls svc.unlinkProject with the project id', () => {
        const fixture = TestBed.createComponent(SonarProjectsTabComponent);
        const action = fixture.componentInstance['rowActions']().find(
          (a) => a.label === 'Unlink project',
        )!;
        action.handler({ ...MOCK_PROJECT, linkedProjectId: 'proj-1' });
        expect(mockSvc.unlinkProject).toHaveBeenCalledWith('sp-1');
      });
    });

    describe('"View metrics" action', () => {
      it('show returns true when the project has a sonarUrl and is linked', () => {
        const fixture = TestBed.createComponent(SonarProjectsTabComponent);
        const action = fixture.componentInstance['rowActions']().find(
          (a) => a.label === 'View metrics',
        )!;
        expect(action.show!({ ...MOCK_PROJECT, linkedProjectId: 'proj-1' })).toBe(true);
      });

      it('show returns false when sonarUrl is null', () => {
        const fixture = TestBed.createComponent(SonarProjectsTabComponent);
        const action = fixture.componentInstance['rowActions']().find(
          (a) => a.label === 'View metrics',
        )!;
        expect(action.show!({ ...MOCK_PROJECT, sonarUrl: null, linkedProjectId: 'proj-1' })).toBe(
          false,
        );
      });

      it('show returns false when the project is not linked', () => {
        const fixture = TestBed.createComponent(SonarProjectsTabComponent);
        const action = fixture.componentInstance['rowActions']().find(
          (a) => a.label === 'View metrics',
        )!;
        expect(action.show!(MOCK_PROJECT)).toBe(false);
      });

      it('handler opens sonarUrl in a new tab', () => {
        const openSpy = vi.spyOn(globalThis, 'open').mockImplementation(() => null);
        const fixture = TestBed.createComponent(SonarProjectsTabComponent);
        const action = fixture.componentInstance['rowActions']().find(
          (a) => a.label === 'View metrics',
        )!;
        action.handler({ ...MOCK_PROJECT, linkedProjectId: 'proj-1' });
        expect(openSpy).toHaveBeenCalledWith(MOCK_PROJECT.sonarUrl, '_blank');
        openSpy.mockRestore();
      });
    });
  });
});
