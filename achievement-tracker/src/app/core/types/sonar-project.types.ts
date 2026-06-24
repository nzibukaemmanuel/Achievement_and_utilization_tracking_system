import type { GqlPage, PageInput } from './gql-page.types';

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

export type SonarProjectPageInput = {
  input: {
    name?: string;
    projectId?: string;
    linked?: boolean;
    page: PageInput;
  };
};

export type GetSonarProjectsResponse = {
  sonarProjects: GqlPage<GqlSonarProject>;
};

// ── Mutation types ────────────────────────────────────────────────────────────

export type LinkSonarProjectVars = {
  sonarProjectIds: string[];
  projectId: string;
};

export type LinkSonarProjectResponse = {
  linkSonarProject: GqlSonarProject[];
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
  sonarUrl: string | null;
  visibility: string;
  lastSyncedAt: string | null;
  linkedProjectId: string | null;
  linkedProjectName: string | null;
};
