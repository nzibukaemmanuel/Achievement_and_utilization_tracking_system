import type { GqlPage, PageInput } from './gql-page.types';

export type GqlArmService = {
  id: string;
  serviceName: string;
  project: { id: string; name: string } | null;
  lastSyncedAt: string | null;
  dashboardUrl: string | null;
};

export type ArmServicePageVars = {
  input: {
    name?: string;
    projectId?: string;
    piPeriodId?: string;
    page: PageInput;
  };
};

export type GetArmServicesResponse = {
  armServices: GqlPage<GqlArmService>;
};

export type SyncArmServicesResponse = {
  syncArmServices: { message: string };
};

/** Display-layer shape used by the ARM Services table. */
export type ArmService = {
  id: string;
  name: string;
  projectId: string | null;
  projectName: string | null;
  lastSyncedAt: string | null;
  dashboardUrl: string | null;
};

/** A Grafana Operational Stability dashboard link for one ARM service. */
export type ArmDashboardLink = {
  name: string;
  url: string;
};
