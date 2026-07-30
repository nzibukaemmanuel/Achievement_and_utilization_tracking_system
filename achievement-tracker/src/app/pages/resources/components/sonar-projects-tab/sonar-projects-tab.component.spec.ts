import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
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
      isLinking: signal(false),
      selectedSonarProjectIds: Object.assign(signal<string[]>([]), { set: vi.fn() }),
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
      pendingLinkProjectId: Object.assign(signal<string | null>(null), { set: vi.fn() }),
      pendingLinkProjectName: Object.assign(signal<string | null>(null), { set: vi.fn() }),
      pendingReturnUrl: Object.assign(signal<string | null>(null), { set: vi.fn() }),
      startLinking: vi.fn(),
      cancelLinking: vi.fn(),
      confirmLinking: vi.fn().mockResolvedValue(undefined),
      dismissPendingLink: vi.fn(),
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
        provideRouter([]),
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
    it('has exactly 2 actions', () => {
      const fixture = TestBed.createComponent(SonarProjectsTabComponent);
      expect(fixture.componentInstance['rowActions']()).toHaveLength(2);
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

  describe('ngOnInit', () => {
    it('sets pendingLinkProjectId, pendingLinkProjectName, and pendingReturnUrl when projectFilter is present', () => {
      TestBed.overrideProvider(ActivatedRoute, {
        useValue: {
          queryParams: of({
            projectFilter: 'proj-1',
            projectName: 'My Project',
            returnUrl: '/pi/42?tab=scores',
          }),
        },
      });
      const fixture = TestBed.createComponent(SonarProjectsTabComponent);
      fixture.detectChanges();

      expect(mockSvc.pendingLinkProjectId.set).toHaveBeenCalledWith('proj-1');
      expect(mockSvc.pendingLinkProjectName.set).toHaveBeenCalledWith('My Project');
      expect(mockSvc.pendingReturnUrl.set).toHaveBeenCalledWith('/pi/42?tab=scores');
      expect(mockSvc.onProjectFilter).not.toHaveBeenCalled();
    });

    it('sets pendingReturnUrl to null when returnUrl param is absent', () => {
      TestBed.overrideProvider(ActivatedRoute, {
        useValue: { queryParams: of({ projectFilter: 'proj-1' }) },
      });
      const fixture = TestBed.createComponent(SonarProjectsTabComponent);
      fixture.detectChanges();

      expect(mockSvc.pendingReturnUrl.set).toHaveBeenCalledWith(null);
    });

    it('does not set pending link state when projectFilter is absent', () => {
      expect.assertions(7);
      TestBed.overrideProvider(ActivatedRoute, {
        useValue: { queryParams: of({}) },
      });
      const fixture = TestBed.createComponent(SonarProjectsTabComponent);
      fixture.detectChanges();

      expect(mockSvc.pendingLinkProjectId.set).not.toHaveBeenCalled();
      expect(mockSvc.pendingLinkProjectName.set).not.toHaveBeenCalled();
      expect(mockSvc.pendingReturnUrl.set).not.toHaveBeenCalled();
      expect(mockSvc.onProjectFilter).not.toHaveBeenCalled();
      expect(mockSvc.onLinkedFilter).not.toHaveBeenCalled();
      expect(mockSvc.startLinking).not.toHaveBeenCalled();
      expect(fixture.componentInstance).toBeTruthy();
    });
  });
});
