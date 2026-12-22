// Committed fallback so `ng test`, `ng lint`, `ng serve` and the type-aware ESLint rules
// can always resolve @environments/environment.
//
// In CI this file is OVERWRITTEN by armsBuildNodeApplication(environmentTargetFile: ...),
// which writes one property per key at secret/<env>/arms-microfrontend/
// achievement-utilization-tracking-frontend. The Vault key names are therefore the
// property names below, verbatim.
interface Environment {
  ssoBaseUrl: string;
  graphqlUrl: string;
  /** Grafana Operational Stability dashboard, used when the backend sends no dashboard link. */
  stabilityDashboardUrl: string;
}

export const environment: Environment = {
  ssoBaseUrl: 'https://amalitech-sso.amalitech-dev.net',
  graphqlUrl: 'http://localhost:8090/graphql',
  stabilityDashboardUrl:
    'https://arms-observability.amalitech-dev.net/d/arms-operational-stability/operational-stability?orgId=1&timezone=utc&var-env=%24__all',
};
