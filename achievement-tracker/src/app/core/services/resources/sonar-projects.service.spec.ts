import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Apollo } from 'apollo-angular';
import { SonarProjectsService } from './sonar-projects.service';
import { ToastService } from '@core/services/toast/toast.service';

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

  it('loadingInitial starts as false', () => {
    expect(svc.loadingInitial()).toBe(false);
  });

  it('searchQuery starts empty', () => {
    expect(svc.searchQuery()).toBe('');
  });

  it('isLinking starts false', () => {
    expect(svc.isLinking()).toBe(false);
  });

  it('selectedSonarProjectIds starts empty', () => {
    expect(svc.selectedSonarProjectIds()).toEqual([]);
  });

  it('selectedLinkProjectId starts null', () => {
    expect(svc.selectedLinkProjectId()).toBeNull();
  });

  it('tableRows starts as an empty array', () => {
    expect(svc.tableRows()).toEqual([]);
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
    it('sets isLinking to true', () => {
      svc.startLinking();
      expect(svc.isLinking()).toBe(true);
    });

    it('clears selectedLinkProjectId', () => {
      svc.selectedLinkProjectId.set('proj-99');
      svc.startLinking();
      expect(svc.selectedLinkProjectId()).toBeNull();
    });

    it('clears linkProjectSearch', () => {
      svc.linkProjectSearch.set('old search');
      svc.startLinking();
      expect(svc.linkProjectSearch()).toBe('');
    });

    it('clears linkProjectTypeFilter', () => {
      svc.linkProjectTypeFilter.set('some-type');
      svc.startLinking();
      expect(svc.linkProjectTypeFilter()).toBe('');
    });
  });

  describe('cancelLinking', () => {
    it('clears isLinking', () => {
      svc.startLinking();
      svc.cancelLinking();
      expect(svc.isLinking()).toBe(false);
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
    it('does nothing when selectedSonarProjectIds is empty', async () => {
      expect.assertions(2);
      const spy = vi
        .spyOn(
          svc as SonarProjectsService & {
            linkProject: (ids: string[], b: string) => Promise<void>;
          },
          'linkProject',
        )
        .mockResolvedValue(undefined);
      await svc.confirmLinking();
      expect(spy).not.toHaveBeenCalled();
      expect(svc.isLinking()).toBe(false);
    });

    it('does nothing when selectedLinkProjectId is null', async () => {
      expect.assertions(2);
      svc.selectedSonarProjectIds.set(['sp-1']);
      const spy = vi
        .spyOn(
          svc as SonarProjectsService & {
            linkProject: (ids: string[], b: string) => Promise<void>;
          },
          'linkProject',
        )
        .mockResolvedValue(undefined);
      await svc.confirmLinking();
      expect(spy).not.toHaveBeenCalled();
      expect(svc.selectedLinkProjectId()).toBeNull();
    });

    it('calls linkProject with the sp ids and selected project id', async () => {
      svc.selectedSonarProjectIds.set(['sp-1']);
      svc.selectedLinkProjectId.set('proj-42');
      const spy = vi
        .spyOn(
          svc as SonarProjectsService & {
            linkProject: (ids: string[], b: string) => Promise<void>;
          },
          'linkProject',
        )
        .mockResolvedValue(undefined);
      await svc.confirmLinking();
      expect(spy).toHaveBeenCalledWith(['sp-1'], 'proj-42');
    });

    it('clears isLinking after linking', async () => {
      svc.selectedSonarProjectIds.set(['sp-1']);
      svc.selectedLinkProjectId.set('proj-42');
      vi.spyOn(
        svc as SonarProjectsService & { linkProject: (ids: string[], b: string) => Promise<void> },
        'linkProject',
      ).mockResolvedValue(undefined);
      await svc.confirmLinking();
      expect(svc.isLinking()).toBe(false);
    });
  });

  describe('onSearchSubmit', () => {
    it('shows an error toast when the Apollo query fails', async () => {
      expect.assertions(3);
      mockApollo.query.mockReturnValue(throwError(() => new Error('network error')));
      await expect(svc.onSearchSubmit('anything')).resolves.toBeUndefined();
      expect(mockToast.error).toHaveBeenCalledWith('Failed to load Sonar projects.');
      expect(svc.loading()).toBe(false);
    });

    it('resets loading to false after the query throws', async () => {
      mockApollo.query.mockReturnValue(throwError(() => new Error('network error')));
      await svc.onSearchSubmit('anything');
      expect(svc.loading()).toBe(false);
    });
  });

  describe('goToPage / nextPage / prevPage', () => {
    it('goToPage sets currentPage and refetches', async () => {
      mockApollo.query.mockReturnValue(
        of({ data: { sonarProjects: { content: [], meta: { totalElements: 0, totalPages: 3 } } } }),
      );
      await svc.goToPage(3);
      expect(svc.currentPage()).toBe(3);
    });

    it('nextPage does not advance past totalPages', async () => {
      mockApollo.query.mockReturnValue(
        of({ data: { sonarProjects: { content: [], meta: { totalElements: 0, totalPages: 1 } } } }),
      );
      await svc.nextPage();
      expect(svc.currentPage()).toBe(1);
    });
  });
});
