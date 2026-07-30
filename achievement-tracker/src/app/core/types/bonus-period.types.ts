import { AuditLogEntry } from './audit-log.types';
import type { GqlPage, PageInput } from './gql-page.types';
import type { Pi } from './pi.types';

export type BonusStatus =
  | 'UPCOMING'
  | 'ACTIVE'
  | 'COMPUTING'
  | 'FINANCE_REVIEW'
  | 'FINALIZED'
  | 'CLOSED';

export type BonusPeriodLoadParams = {
  code?: string;
  status?: string;
  page?: number;
  pageSize?: number;
};

export type BonusPeriodProjectRef = {
  id: string;
  name: string;
  type: string | null;
  bonusEligibility: string | null;
};

export type BonusPeriodListItem = {
  id: string;
  code: string;
  startDate: string;
  endDate: string;
  status: BonusStatus;
  createdAt: string | null;
  updatedAt: string | null;
};

export type BonusPeriod = BonusPeriodListItem & {
  piPeriod: Pi | null;
  clientProjects: BonusPeriodProjectRef[];
  createdBy: { id: string; fullName: string; email: string };
};

export type BonusPeriodProjectScore = {
  id: string;
  name: string;
  targetAchievement: number;
};

export type CreateBonusPeriodInput = {
  startDate: Date;
  endDate: Date;
};

export type UpdateBonusPeriodInput = {
  startDate: Date;
  endDate: Date;
};

export type ListBonusPeriodsResponse = { bonusPeriods: GqlPage<BonusPeriodListItem> };
export type ListBonusPeriodsVars = {
  input: { code?: string | null; status?: string | null; page: PageInput };
};

export type GetBonusPeriodResponse = { bonusPeriod: BonusPeriod };
export type GetBonusPeriodVars = { id: string };

export type JustEndedBonusPeriodResponse = { justEndedBonusPeriod: BonusPeriodListItem };

export type CreateBonusPeriodResponse = { createBonusPeriod: BonusPeriodListItem };
export type CreateBonusPeriodVars = { input: { startDate: string; endDate: string } };

export type UpdateBonusPeriodResponse = { updateBonusPeriod: BonusPeriodListItem };
export type UpdateBonusPeriodVars = {
  id: string;
  input: { startDate?: string; endDate?: string; status?: BonusStatus };
};

export type DeleteBonusPeriodResponse = { deleteBonusPeriod: { message: string } };
export type DeleteBonusPeriodVars = { id: string };

export type FinalizeStaffingCapsResponse = { finalizeStaffingCaps: BonusPeriodListItem };
export type FinalizeStaffingCapsVars = { id: string };

export type SubmitFinanceApprovalResponse = { submitFinanceApproval: BonusPeriodListItem };
export type SubmitFinanceApprovalVars = { id: string };

export type CloseBonusPeriodResponse = { closeBonusPeriod: BonusPeriodListItem };
export type CloseBonusPeriodVars = { id: string };

export type BonusCapOverrideEntry = {
  id: string;
  bonusPeriod?: { id: string };
  employee: { id: string; fullName?: string | null; email?: string | null };
  periodMonth: number;
  periodYear: number;
  oldMaxBonus: number;
  newMaxBonus: number;
  appliedBy: { id: string; fullName?: string | null; email?: string | null } | null;
  appliedAt: string;
};

export type CapOverrideHistoryResponse = {
  capOverrideHistory: GqlPage<BonusCapOverrideEntry>;
};
export type CapOverrideHistoryVars = { bonusPeriodId: string; input: PageInput };

export type FinanceEntryHistoryResponse = { financeEntryHistory: GqlPage<AuditLogEntry> };
export type FinanceEntryHistoryVars = { bonusPeriodId: string; input: PageInput };

export type BonusPeriodFinanceApprovalLogResponse = {
  bonusPeriodFinanceApprovalLog: AuditLogEntry | null;
};
export type BonusPeriodFinanceApprovalLogVars = { bonusPeriodId: string };

export type AssignPiPeriodResponse = { assignPiPeriodToBonusPeriod: BonusPeriod };
export type AssignPiPeriodVars = { input: { bonusPeriodId: string; piPeriodId: string } };

export type UnassignPiPeriodResponse = { unassignPiPeriodFromBonusPeriod: BonusPeriod };
export type UnassignPiPeriodVars = { bonusPeriodId: string };

export type AssignClientProjectsResponse = { assignClientProjectsToBonusPeriod: BonusPeriod };
export type UnassignClientProjectsResponse = { unassignClientProjectsFromBonusPeriod: BonusPeriod };
export type AssignClientProjectsVars = { input: { bonusPeriodId: string; projectIds: string[] } };
