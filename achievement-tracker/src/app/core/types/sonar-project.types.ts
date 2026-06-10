import type { GqlPage } from './gql-page.types';

// ── GQL response shape (from backend) ────────────────────────────────────────

export type GqlSonarProject = {
  id: string;
  sonarKey: string;
  name: string;
  sonarUrl: string | null;
  qualifier: string | null;
  visibility: string | null;
  lastSyncedAt: string | null;
  project: { id: string; name: string } | null;
};

// ── Query types ───────────────────────────────────────────────────────────────

// Sonar backend uses `size` (not `pageSize`) in its PageInput
type SonarPageInput = {
  page: number;
  size: number;
};

export type SonarProjectPageInput = {
  input: {
    name?: string;
    projectId?: string;
    linked?: boolean;
    page: SonarPageInput;
  };
};

export type GetSonarProjectsResponse = {
  sonarProjects: GqlPage<GqlSonarProject>;
};

// ── Mutation types ────────────────────────────────────────────────────────────

export type LinkSonarProjectVars = {
  sonarProjectId: string;
  projectId: string;
};

export type LinkSonarProjectResponse = {
  linkSonarProject: GqlSonarProject;
};

export type UnlinkSonarProjectVars = {
  sonarProjectId: string;
};

export type UnlinkSonarProjectResponse = {
  unlinkSonarProject: GqlSonarProject;
};

export type TriggerSonarProjectSyncResponse = {
  triggerSonarProjectSync: { message: string };
};

// ── Display-layer type (used by UI components) ────────────────────────────────

export type SonarProject = {
  id: string;
  name: string;
  sonarKey: string;
  visibility: string;
  lastSyncedAt: string | null;
  linkedProjectId: string | null;
  linkedProjectName: string | null;
};
