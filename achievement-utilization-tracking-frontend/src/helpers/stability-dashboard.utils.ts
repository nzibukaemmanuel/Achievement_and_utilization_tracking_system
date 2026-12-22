const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Builds the Grafana Operational Stability link for one or more services, the same way the backend does
 * when it has a dashboard URL configured: each service goes in its own `var-service` and the PI's dates
 * in `from` / `to` (UTC milliseconds).
 *
 * @param baseUrl the environment's dashboard URL; empty means no dashboard is configured
 * @returns the link, or null when no base URL is configured
 */
export function buildStabilityDashboardUrl(
  baseUrl: string,
  services: string | readonly string[],
  period?: { startDate: string; endDate: string | null },
): string | null {
  if (!baseUrl) return null;
  const url = new URL(baseUrl);
  url.searchParams.delete('var-service');
  for (const name of typeof services === 'string' ? [services] : services) {
    url.searchParams.append('var-service', name);
  }
  if (period) {
    const from = Date.parse(period.startDate);
    if (!Number.isNaN(from)) url.searchParams.set('from', String(from));
    const end = period.endDate ? Date.parse(period.endDate) : Number.NaN;
    if (!Number.isNaN(end)) url.searchParams.set('to', String(end + DAY_MS - 1));
  }
  return url.toString();
}

/** Whether a metric is the Operational Stability one ("Operation Stability" or "Operational Stability"). */
export function isStabilityMetricName(name: string): boolean {
  return /operation(al)?\s+stability/i.test(name);
}

/**
 * The environment's Grafana dashboard URL, or '' when the environment does not define one. CI builds
 * the environment file from Vault, so the key may be missing; reading it loosely keeps the build
 * working and just leaves out the fallback link.
 */
export function stabilityDashboardBaseUrl(env: object): string {
  const value = (env as Record<string, unknown>)['stabilityDashboardUrl'];
  return typeof value === 'string' ? value : '';
}
