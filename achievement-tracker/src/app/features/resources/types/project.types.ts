export type ProjectType = 'Client' | 'Internal';

export type BonusEligibility = 'Client' | 'Internal Approved' | 'Internal Unapproved';

export type ProjectStatus = 'Active' | 'Inactive';

export interface Project {
  readonly id: string;
  readonly name: string;
  readonly projectType: ProjectType;
  readonly bonusEligibility: BonusEligibility;
  readonly clientName?: string;
  readonly status?: ProjectStatus;
}
