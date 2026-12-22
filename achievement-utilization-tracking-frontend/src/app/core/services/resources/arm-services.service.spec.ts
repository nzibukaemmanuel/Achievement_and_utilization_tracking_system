import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ArmServicesService } from './arm-services.service';
import { ToastService } from '@core/services/toast/toast.service';
import { environment } from '@environments/environment';
import { stabilityDashboardBaseUrl } from '@helpers/stability-dashboard.utils';

const SERVICES = [
  {
    id: '1',
    serviceName: 'ALS Backend',
    project: { id: 'p-1', name: 'AUTS' },
    lastSyncedAt: '2026-11-01T10:00:00Z',
    dashboardUrl: 'https://grafana/d/1',
  },
  { id: '2', serviceName: 'Orphan', project: null, lastSyncedAt: null, dashboardUrl: null },
];

describe('ArmServicesService', () => {
  let svc: ArmServicesService;
  const apollo = { query: vi.fn(), mutate: vi.fn() };
  const toast = { success: vi.fn(), error: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    apollo.query.mockImplementation(({ variables }: { variables: unknown }) =>
      of({
        data: {
          armServices: {
            content: SERVICES,
            meta: { totalElements: 2, totalPages: 1, currentPage: 0 },
          },
          piPeriods: { content: [{ id: 'pi-1', code: 'PI-26.1' }] },
          variables,
        },
      }),
    );
    TestBed.configureTestingModule({
      providers: [
        ArmServicesService,
        { provide: Apollo, useValue: apollo },
        { provide: ToastService, useValue: toast },
      ],
    });
    svc = TestBed.inject(ArmServicesService);
  });

  const lastServicesInput = () =>
    apollo.query.mock.calls
      .map((c) => c[0])
      .filter((o) => o.variables.input.page.pageSize !== 1000)
      .at(-1).variables.input;

  it('maps services from the backend, allowing a missing project', async () => {
    await svc.load();
    expect(svc.tableRows()).toEqual([
      expect.objectContaining({ name: 'ALS Backend', projectName: 'AUTS' }),
      expect.objectContaining({ name: 'Orphan', projectId: null, projectName: null }),
    ]);
    expect(svc.tableMeta().totalElements).toBe(2);
  });

  it('shows the newest sync time of the services as the last synced date', async () => {
    expect(svc.lastSyncedDate()).toBe('');
    await svc.load();
    expect(svc.lastSyncedDate()).toBe('1 Nov 2026');
  });

  it('keeps the last synced date empty when no service has been synced', async () => {
    apollo.query.mockImplementation(() =>
      of({
        data: {
          armServices: {
            content: [SERVICES[1]],
            meta: { totalElements: 1, totalPages: 1, currentPage: 0 },
          },
          piPeriods: { content: [] },
        },
      }),
    );
    await svc.load();
    expect(svc.lastSyncedDate()).toBe('');
  });

  it('builds project and PI options from the data', async () => {
    await svc.load();
    expect(svc.projectOptions().map((o) => o.label)).toEqual(['All projects', 'AUTS']);
    expect(svc.piOptions()).toEqual([
      { value: '', label: 'All PIs' },
      { value: 'pi-1', label: 'PI-26.1' },
    ]);
  });

  it('sends search, project and PI filters to the backend and resets to page 1', async () => {
    svc.currentPage.set(3);
    await svc.onSearchSubmit('als');
    await svc.onProjectFilter('p-1');
    await svc.onPiFilter('pi-1');
    expect(svc.currentPage()).toBe(1);
    expect(lastServicesInput()).toEqual({
      name: 'als',
      projectId: 'p-1',
      piPeriodId: 'pi-1',
      page: { page: 0, pageSize: svc.pageSize() },
    });
  });

  it('syncs, reloads and shows the backend message', async () => {
    apollo.mutate.mockReturnValue(
      of({ data: { syncArmServices: { message: 'Synced 2 ARM services' } } }),
    );
    await svc.sync();
    expect(apollo.mutate).toHaveBeenCalledOnce();
    expect(toast.success).toHaveBeenCalledWith('Synced 2 ARM services');
    expect(svc.syncing()).toBe(false);
  });

  it('shows an error when the sync fails', async () => {
    apollo.mutate.mockReturnValue(throwError(() => new Error('boom')));
    await svc.sync();
    expect(toast.error).toHaveBeenCalledWith(expect.stringContaining('SLA Monitor'));
    expect(svc.syncing()).toBe(false);
  });

  it('returns the Grafana links of a project for a PI, preferring the backend link', async () => {
    const links = await svc.fetchDashboardLinks('p-1', 'pi-1');
    expect(links[0]).toEqual({ name: 'ALS Backend', url: 'https://grafana/d/1' });
    expect(apollo.query.mock.calls.at(-1)?.[0].variables.input).toMatchObject({
      projectId: 'p-1',
      piPeriodId: 'pi-1',
    });
  });

  it('builds the link from the environment dashboard URL when the backend sends none', async () => {
    const links = await svc.fetchDashboardLinks('p-1', 'pi-1', {
      startDate: '2026-09-01',
      endDate: '2026-11-30',
    });
    const url = new URL(links[1].url);
    expect(links[1].name).toBe('Orphan');
    expect(url.origin + url.pathname).toBe(
      new URL(stabilityDashboardBaseUrl(environment)).origin +
        new URL(stabilityDashboardBaseUrl(environment)).pathname,
    );
    expect(url.searchParams.get('var-service')).toBe('Orphan');
    expect(url.searchParams.get('from')).toBe(String(Date.UTC(2026, 8, 1)));
  });

  it('returns no Grafana links, without a toast, when the request fails', async () => {
    apollo.query.mockReturnValue(throwError(() => new Error('boom')));
    const links = await svc.fetchDashboardLinks('p-1', 'pi-1');
    expect(links).toEqual([]);
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('shows an error when loading fails', async () => {
    apollo.query.mockReturnValue(throwError(() => new Error('boom')));
    await svc.load();
    expect(toast.error).toHaveBeenCalledWith('Failed to load ARM services.');
  });
});
