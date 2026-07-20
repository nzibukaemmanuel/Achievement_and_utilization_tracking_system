import type { GqlPage, GqlWithId, PageInput } from './gql-page.types';

// ── Display-layer type ────────────────────────────────────────────────────────

export type Stakeholder = {
  id: string;
  name: string;
  email: string;
  title: string | null;
};

// ── Gql-mirror layer ───────────────────────────────────────────────────────────

export type GqlStakeholder = {
  id: string;
  name: string;
  email: string;
  title: string | null;
};

export type StakeholderPageInput = {
  input: {
    name?: string;
    page?: PageInput;
  };
};

// ── Query/mutation types ───────────────────────────────────────────────────────

export type GetStakeholdersResponse = {
  stakeholders: GqlPage<GqlStakeholder>;
};

export type CreateStakeholderVars = {
  input: { name: string; email: string; title?: string };
};

export type CreateStakeholderResponse = {
  createStakeholder: GqlStakeholder;
};

export type UpdateStakeholderVars = {
  id: string;
  input: { name?: string; email?: string; title?: string };
};

export type UpdateStakeholderResponse = {
  updateStakeholder: GqlStakeholder;
};

export type DeleteStakeholderResponse = {
  deleteStakeholder: { message: string };
};

export type DeleteStakeholderVars = GqlWithId;
