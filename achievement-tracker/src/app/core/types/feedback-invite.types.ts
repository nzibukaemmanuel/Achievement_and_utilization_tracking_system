// ── Display-layer type ────────────────────────────────────────────────────────

export type FeedbackInviteStatus = 'PENDING' | 'SUBMITTED';

export type FeedbackInvite = {
  id: string;
  projectName: string;
  piPeriodCode: string;
  formTemplateId: string;
  formTemplateTitle: string;
  status: FeedbackInviteStatus;
  sentAt: string | null;
};

// ── Gql-mirror layer ───────────────────────────────────────────────────────────

export type GqlFeedbackInvite = {
  id: string;
  project: { id: string; name: string };
  piPeriod: { id: string; code: string };
  formTemplate: { id: string; title: string };
  status: FeedbackInviteStatus;
  sentAt: string | null;
};

// ── Query types ─────────────────────────────────────────────────────────────────

export type GetMyFeedbackInvitesResponse = {
  myFeedbackInvites: GqlFeedbackInvite[];
};
