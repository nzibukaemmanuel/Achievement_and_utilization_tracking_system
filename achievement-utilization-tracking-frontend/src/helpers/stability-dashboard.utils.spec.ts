import { buildStabilityDashboardUrl, stabilityDashboardBaseUrl } from './stability-dashboard.utils';

const BASE =
  'https://grafana.example/d/arms-operational-stability/operational-stability?orgId=1&var-env=%24__all';

describe('buildStabilityDashboardUrl', () => {
  it('returns null when no dashboard is configured', () => {
    expect(buildStabilityDashboardUrl('', 'svc')).toBeNull();
  });

  it('adds the service to the dashboard link', () => {
    const url = new URL(buildStabilityDashboardUrl(BASE, 'tam-works-backend')!);
    expect(url.searchParams.get('var-service')).toBe('tam-works-backend');
    expect(url.searchParams.get('orgId')).toBe('1');
    expect(url.searchParams.has('from')).toBe(false);
  });

  it('lists every service of a project, replacing any service already in the link', () => {
    const url = new URL(
      buildStabilityDashboardUrl(`${BASE}&var-service=old`, ['svc-frontend', 'svc-backend'])!,
    );
    expect(url.searchParams.getAll('var-service')).toEqual(['svc-frontend', 'svc-backend']);
  });

  it('opens the whole dashboard when the project has no services', () => {
    const url = new URL(buildStabilityDashboardUrl(BASE, [])!);
    expect(url.searchParams.has('var-service')).toBe(false);
  });

  it('covers the PI dates, ending at the last millisecond of the end date', () => {
    const url = new URL(
      buildStabilityDashboardUrl(BASE, 'svc', { startDate: '2026-09-01', endDate: '2026-11-30' })!,
    );
    expect(url.searchParams.get('from')).toBe(String(Date.UTC(2026, 8, 1)));
    expect(url.searchParams.get('to')).toBe(String(Date.UTC(2026, 11, 1) - 1));
  });

  it('leaves the end of the range open when the PI has no end date', () => {
    const url = new URL(
      buildStabilityDashboardUrl(BASE, 'svc', { startDate: '2026-09-01', endDate: null })!,
    );
    expect(url.searchParams.has('from')).toBe(true);
    expect(url.searchParams.has('to')).toBe(false);
  });
});

describe('stabilityDashboardBaseUrl', () => {
  it('returns the configured URL', () => {
    expect(stabilityDashboardBaseUrl({ stabilityDashboardUrl: 'https://grafana/d/x' })).toBe(
      'https://grafana/d/x',
    );
  });

  it('returns an empty string when the environment has no such key (Vault-built environment)', () => {
    expect(stabilityDashboardBaseUrl({ graphqlUrl: 'a', ssoBaseUrl: 'b' })).toBe('');
  });
});
