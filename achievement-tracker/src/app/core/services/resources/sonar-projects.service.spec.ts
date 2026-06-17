import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Apollo } from 'apollo-angular';
import { SonarProjectsService } from './sonar-projects.service';
import { ToastService } from '@core/services/toast/toast.service';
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

describe('SonarProjectsService', () => {
  let svc: SonarProjectsService;
  let mockApollo: { query: ReturnType<typeof vi.fn>; mutate: ReturnType<typeof vi.fn> };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockApollo = {
      query: vi.fn().mockReturnValue(of({ data: null })),
      mutate: vi.fn().mockReturnValue(of({ data: null })),
    };
    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        SonarProjectsService,
        { provide: Apollo, useValue: mockApollo },
        { provide: ToastService, useValue: mockToast },
      ],
    });
    svc = TestBed.inject(SonarProjectsService);
  });

  afterEach(() => vi.clearAllMocks());

  it('creates successfully', () => {
    expect(svc).toBeTruthy();
  });

  it('loading starts as false', () => {
    expect(svc.loading()).toBe(false);
  });

  it('searchQuery starts empty', () => {
    expect(svc.searchQuery()).toBe('');
  });

  it('linkingProject starts null', () => {
    expect(svc.linkingProject()).toBeNull();
  });

  it('selectedLinkProjectId starts null', () => {
    expect(svc.selectedLinkProjectId()).toBeNull();
  });

  it('filteredProjects starts as an empty array', () => {
    expect(svc.filteredProjects()).toEqual([]);
  });

  describe('onSearch', () => {
    it('sets searchQuery to the given value', () => {
      svc.onSearch('my-query');
      expect(svc.searchQuery()).toBe('my-query');
    });

    it('overwrites a previous searchQuery', () => {
      svc.onSearch('first');
      svc.onSearch('second');
      expect(svc.searchQuery()).toBe('second');
    });
  });

  describe('startLinking', () => {
    it('sets linkingProject to the given SonarProject', () => {
      svc.startLinking(MOCK_PROJECT);
      expect(svc.linkingProject()).toEqual(MOCK_PROJECT);
    });

    it('clears selectedLinkProjectId', () => {
      svc.selectedLinkProjectId.set('proj-99');
      svc.startLinking(MOCK_PROJECT);
      expect(svc.selectedLinkProjectId()).toBeNull();
    });

    it('clears linkProjectSearch', () => {
      svc.linkProjectSearch.set('old search');
      svc.startLinking(MOCK_PROJECT);
      expect(svc.linkProjectSearch()).toBe('');
    });

    it('clears linkProjectTypeFilter', () => {
      svc.linkProjectTypeFilter.set('some-type');
      svc.startLinking(MOCK_PROJECT);
      expect(svc.linkProjectTypeFilter()).toBe('');
    });
  });

  describe('cancelLinking', () => {
    it('clears linkingProject', () => {
      svc.startLinking(MOCK_PROJECT);
      svc.cancelLinking();
      expect(svc.linkingProject()).toBeNull();
    });

    it('clears selectedLinkProjectId', () => {
      svc.selectedLinkProjectId.set('proj-99');
      svc.cancelLinking();
      expect(svc.selectedLinkProjectId()).toBeNull();
    });

    it('clears linkProjectSearch', () => {
      svc.linkProjectSearch.set('search');
      svc.cancelLinking();
      expect(svc.linkProjectSearch()).toBe('');
    });
  });

  describe('confirmLinking', () => {
    it('does nothing when linkingProject is null', async () => {
      const spy = vi
        .spyOn(
          svc as SonarProjectsService & { linkProject: (a: string, b: string) => Promise<void> },
          'linkProject',
        )
        .mockResolvedValue(undefined);
      await svc.confirmLinking();
      expect(spy).not.toHaveBeenCalled();
    });

    it('does nothing when selectedLinkProjectId is null', async () => {
      svc.linkingProject.set(MOCK_PROJECT);
      const spy = vi
        .spyOn(
          svc as SonarProjectsService & { linkProject: (a: string, b: string) => Promise<void> },
          'linkProject',
        )
        .mockResolvedValue(undefined);
      await svc.confirmLinking();
      expect(spy).not.toHaveBeenCalled();
    });

    it('calls linkProject with the sp id and selected project id', async () => {
      svc.linkingProject.set(MOCK_PROJECT);
      svc.selectedLinkProjectId.set('proj-42');
      const spy = vi
        .spyOn(
          svc as SonarProjectsService & { linkProject: (a: string, b: string) => Promise<void> },
          'linkProject',
        )
        .mockResolvedValue(undefined);
      await svc.confirmLinking();
      expect(spy).toHaveBeenCalledWith('sp-1', 'proj-42');
    });

    it('clears linkingProject after linking', async () => {
      svc.linkingProject.set(MOCK_PROJECT);
      svc.selectedLinkProjectId.set('proj-42');
      vi.spyOn(
        svc as SonarProjectsService & { linkProject: (a: string, b: string) => Promise<void> },
        'linkProject',
      ).mockResolvedValue(undefined);
      await svc.confirmLinking();
      expect(svc.linkingProject()).toBeNull();
    });
  });

  describe('onSearchSubmit', () => {
    it('swallows an Apollo query error without surfacing its own toast', async () => {
      // The service delegates error toasts to Apollo's errorLink to avoid
      // duplicates, so the catch block must not call toast.error directly.
      mockApollo.query.mockReturnValue(throwError(() => new Error('network error')));
      await expect(svc.onSearchSubmit('anything')).resolves.toBeUndefined();
      expect(mockToast.error).not.toHaveBeenCalled();
    });

    it('resets loading to false after the query throws', async () => {
      mockApollo.query.mockReturnValue(throwError(() => new Error('network error')));
      await svc.onSearchSubmit('anything');
      expect(svc.loading()).toBe(false);
    });
  });

  describe('navigateToPage', () => {
    it('calls pagination.goTo when given a number', () => {
      const spy = vi.spyOn(svc.pagination, 'goTo');
      svc.navigateToPage(3);
      expect(spy).toHaveBeenCalledWith(3);
    });

    it('does not call pagination.goTo when given "..."', () => {
      const spy = vi.spyOn(svc.pagination, 'goTo');
      svc.navigateToPage('...');
      expect(spy).not.toHaveBeenCalled();
    });
  });
});
