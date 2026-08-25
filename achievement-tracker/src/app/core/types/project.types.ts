import type { Stakeholder } from '@core/types/stakeholder.types';

export type { ProjectType } from '@core/enum/project-type.enum';
export type { Stakeholder } from '@core/types/stakeholder.types';

export type BonusEligibility = 'Client' | 'Internal Approved' | 'Client Non-Billable';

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
  bonusEligibility: string | null;
  status: string | null;
  startDate?: string | null;
  endDate?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type PiProject = {
  id: string;
  name: string;
  type: string | null;
  bonusEligible: string;
};

export type ProjectPiHistoryItem = {
  id: string;
  code: string;
  status: string;
};

export type ProjectDetailRow = ProjectPiHistoryItem | Stakeholder;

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
