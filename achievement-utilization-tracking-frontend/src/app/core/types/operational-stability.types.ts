export type StabilitySyncStatus = 'PENDING' | 'SUCCESS' | 'PARTIAL' | 'FAILED';

/** Outcome of syncing one project's Operational Stability for a PI. */
export type StabilitySyncResult = {
  id: string;
  project: { id: string; name: string };
  syncStatus: StabilitySyncStatus;
  stabilityValue: number | null;
  errorMessage: string | null;
};

export type SyncOperationalStabilityResponse = {
  syncOperationalStability: StabilitySyncResult[];
};

export type SyncProjectOperationalStabilityResponse = {
  syncProjectOperationalStability: StabilitySyncResult;
};

/** One project's saved Operational Stability in a PI, with its last sync result and any value held for review. */
export type OperationalStabilityMetric = {
  id: string;
  project: { id: string; name: string };
  stabilityValue: number | null;
  /** How the last sync attempt for this project ended. It stays until the next sync. */
  syncStatus: StabilitySyncStatus;
  /** Why the last attempt failed or was only partial; empty on success. */
  errorMessage: string | null;
  /** When a sync last succeeded for this project. */
  lastSyncedAt: string | null;
  /** When a sync was last attempted, successful or not. */
  lastAttemptAt: string | null;
  /** A re-synced value that differed from the saved one on a completed PI. Not applied. */
  heldValue: number | null;
  heldAt: string | null;
};

export type GetOperationalStabilityResponse = {
  operationalStability: OperationalStabilityMetric | null;
};

export type GetOperationalStabilityVars = { projectId: string; piPeriodId: string };

/** A changed value waiting for review: what is saved and what the re-sync returned. */
export type HeldStabilityChange = {
  current: number | null;
  held: number;
  heldAt: string | null;
};

/** What the Project Scores table shows about a project's last Operational Stability sync. */
export type StabilitySyncInfo = {
  syncStatus: StabilitySyncStatus;
  errorMessage: string | null;
  lastSyncedAt: string | null;
  lastAttemptAt: string | null;
};
