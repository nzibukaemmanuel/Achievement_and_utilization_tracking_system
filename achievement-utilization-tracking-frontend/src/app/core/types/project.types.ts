import type { Stakeholder } from '@core/types/stakeholder.types';

export type { ProjectType } from '@core/enum/project-type.enum';
export type { Stakeholder } from '@core/types/stakeholder.types';

export enum ProjectStatus {
  NOT_STARTED = 'NOT_STARTED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}

export type Project = {
  id: string;
  externalId?: string | null;
  name: string;
  clientName?: string | null;
  type: string | null;
  status: string | null;
  startDate?: string | null;
  endDate?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  /** The framework scoring the project in the PI it was filtered by; null otherwise. */
  framework?: { id: string; name: string } | null;
};

export type PiProject = {
  id: string;
  name: string;
  type: string | null;
};

export type ProjectPiHistoryItem = {
  id: string;
  code: string;
  status: string;
  startDate?: string | null;
  endDate?: string | null;
};

/** One assignment of a scoring framework to a project, as the backend's assignment history lists it. */
export type ProjectFrameworkAssignmentEvent = {
  id: string;
  piPeriodId: string;
  frameworkId: string;
  assignedBy: string;
  assignedAt: string;
  /** The day the assignment stopped applying, as the backend reports it; null while it applies. */
  endedAt: string | null;
  isCurrent: boolean;
};

/**
 * A row of the project's Program Increment table: one framework assignment within a PI, or a PI the
 * project has no framework in (then every field after the status is empty).
 */
export type ProjectFrameworkHistoryRow = {
  /** Unique per row; a PI has one row for every framework the project was scored with in it. */
  id: string;
  /** The PI's code. */
  code: string;
  status: string;
  framework: string;
  assignmentDate: string;
  /** When the framework stopped applying; null while it still does. */
  endDate: string | null;
  isCurrent: boolean;
  assignedBy: string;
  /** The PI the row belongs to. */
  piId: string;
  /** The framework assigned; null for a PI the project has no framework in. */
  frameworkId: string | null;
  /** True when a newer assignment in the same PI took this one's place. */
  replaced: boolean;
  /**
   * The frameworks the backend replaced in this PI, newest first, each with the scores it had when
   * it was replaced. Only on the PI's current assignment, and only when it replaced any.
   */
  replacements?: ProjectFrameworkScoreSnapshot[];
};

/** A metric of an assignment's framework, with the score the project achieved on it. */
export type ProjectAssignmentMetricScore = {
  id: string;
  name: string;
  weight: number;
  /** Null until the project has been scored on the metric. */
  achievedScore: number | null;
};

/** The scores a project has under one framework in one PI. */
export type ProjectAssignmentScores = {
  metrics: ProjectAssignmentMetricScore[];
  /** Null until the Target Achievement is computed. */
  targetAchievement: number | null;
  /** When the Target Achievement was computed; null until it is. */
  targetComputedAt: string | null;
};

/** What a project had under a framework when it was replaced in a PI: its scores at that moment. */
export type ProjectFrameworkScoreSnapshot = {
  id: string;
  piPeriodId: string;
  frameworkId: string;
  frameworkName: string;
  /** When the framework was replaced. */
  replacedAt: string;
  scores: ProjectAssignmentScores;
};

export type ProjectDetailRow = ProjectFrameworkHistoryRow | Stakeholder;

export type ObjectiveScoreRow = {
  id: string;
  existingId?: string;
  isDefault: boolean;
  objective: string;
  objectiveScore: string;
  businessValueRank: string;
  businessValue?: string;
  description?: string;
};
export type ProjectScore = {
  id: string;
  projectName: string;
  scores: Record<string, number | null>;
};

export type FrameworkColumn = {
  id: string;
  name: string;
  visible: boolean;
};

export type ScoringFramework = {
  id: string;
  name: string;
  weights: Record<string, string>;
};
