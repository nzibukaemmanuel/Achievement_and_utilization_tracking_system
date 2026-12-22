import { PiStatus } from '@core/types/pi.types';
import { PageInput, FilterById, GqlPage } from './gql-page.types';
import { Project, ProjectPiHistoryItem } from './project.types';
export type ResourcePageTab =
  | 'projects'
  | 'clock-it'
  | 'employees'
  | 'sonar-projects'
  | 'arm-services'
  | 'stakeholders';

export type ResourceStatus = 'Active' | 'On Leave' | 'Inactive';

export type ResourceRole =
  | 'Software Engineer'
  | 'Senior Software Engineer'
  | 'Tech Lead'
  | 'Product Manager'
  | 'UX Designer'
  | 'QA Engineer'
  | 'DevOps Engineer'
  | 'Data Analyst';

export type Resource = {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly role: ResourceRole;
  readonly department: string;
  readonly utilizationRate: number;
  readonly status: ResourceStatus;
  readonly joinedAt: string;
};

export type ResourceStats = {
  readonly totalResources: number;
  readonly activeResources: number;
  readonly onLeaveResources: number;
  readonly averageUtilization: number;
};

export type Employee = {
  id: string;
  fullName: string;
  seniorityLevel: { id: string; name: string } | null;
  country: string;
  isActive: boolean;
};

export type Assignment = {
  id: string;
  employee: { id: string };
  project: { id: string; name: string };
  startDate: string | null;
  endDate: string | null;
  capacity: number;
  status: string;
  billabilityStatus: string | null;
};

export type ClockItEntry = {
  id: string;
  employee: { id: string; fullName: string };
  project: { id: string; name: string };
  periodMonth: number;
  periodYear: number;
};

export type PiPageInput = {
  name?: string;
  status?: PiStatus;
  page: PageInput;
};

export type EmployeePageInput = {
  page: PageInput;
  role?: string;
  seniorityLevel?: string;
  country?: string;
};
export type ClockitPageInput = {
  projectId?: string;
  employeeId?: string;
  year?: number;
  month?: number;
  page: PageInput;
};
export type ProjectPageInput = {
  page: PageInput;
  filter?: FilterById;
  status?: string;
  type?: string;
};
export type AssignmentPageInput = {
  page: PageInput;
  filter?: FilterById;
  employeeId?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
};

export type PiPeriod = {
  id: string;
  code: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
};

export type GetEmployeesResponse = {
  employees: GqlPage<Employee>;
};

export type GetAssignmentsResponse = {
  assignments: GqlPage<Assignment>;
};

export type GetProjectsResponse = {
  projects: GqlPage<Project>;
};

export type GetProjectDetailResponse = {
  project: (Project & { piPeriods: ProjectPiHistoryItem[] }) | null;
};

export type GetProjectFrameworkHistoryResponse = {
  projectScoringFrameworkHistory: GqlPage<{
    id: string;
    assignedAt: string;
    endedAt: string | null;
    isCurrent: boolean;
    piPeriod: { id: string };
    scoringFramework: { id: string };
    assignedBy: { fullName: string | null } | null;
  }>;
};

export type GetProjectFrameworkHistoryVars = {
  projectId: string;
  page: PageInput;
};

export type GetProjectFrameworkAssignmentDetailsResponse = {
  projectFrameworkAssignmentDetails: {
    piPeriod: {
      id: string;
      code: string;
      startDate: string | null;
      endDate: string | null;
      status: string;
    };
    scoringFramework: { id: string; name: string; isActive: boolean };
    /** Null when the project's assignment in that PI is for a different framework. */
    assignment: {
      id: string;
      assignedAt: string;
      endedAt: string | null;
      isCurrent: boolean;
      assignedBy: { fullName: string | null } | null;
    } | null;
    metrics: { id: string; name: string; weight: number; achievedScore: number | null }[];
    /**
     * Live for the assigned framework; for a framework replaced in that PI, the one from its
     * newest score snapshot. Null when it was never computed.
     */
    targetAchievement: { taScore: number; computedAt: string } | null;
  };
};

export type GetProjectFrameworkAssignmentDetailsVars = {
  projectId: string;
  piPeriodId: string;
  frameworkId: string;
};

export type GetClockItEntriesResponse = {
  clockitEntries: GqlPage<ClockItEntry>;
};

/** Why a Clock-IT entry could not be matched in AUTS. The employee is checked first. */
export type ClockItUnmatchedReason = 'EMPLOYEE_NOT_FOUND' | 'PROJECT_NOT_FOUND';

/** A Clock-IT entry the sync could not match to an AUTS employee or project. */
export type ClockItUnmatchedEntry = {
  id: string;
  /** Clock-IT's own employee number; there is no name because the match is what failed. */
  clockitEmployeeId: string;
  clockitProjectId: string;
  /** Null when the project itself was not found. */
  project: { id: string; name: string } | null;
  periodMonth: number;
  periodYear: number;
  reason: ClockItUnmatchedReason;
  createdAt: string | null;
};

export type ClockItUnmatchedVars = {
  year?: number | null;
  month?: number | null;
  page: PageInput;
};

export type GetClockItUnmatchedEntriesResponse = {
  clockitUnmatchedEntries: GqlPage<ClockItUnmatchedEntry>;
};

export type GetPiPeriodsResponse = {
  piPeriods: GqlPage<PiPeriod>;
};

/** Inclusive date range to sync, both as "yyyy-MM-dd". */
export type ClockItSyncRange = {
  from: string;
  to: string;
};

export type SyncClockItEntriesResponse = {
  syncClockitEntries: { message: string };
};

export type SyncClockItEntriesVars = Partial<ClockItSyncRange>;

export type SyncResourcesResponse = {
  syncResources: {
    employeesSynced: number;
    projectsSynced: number;
    assignmentsSynced: number;
    errors: string[];
  };
};

export interface ClockItFilters {
  projectId?: string;
  month?: number | null;
  year?: number | null;
}

export type GetFrameworkScoreHistoryResponse = {
  frameworkScoreHistory: {
    id: string;
    projectId: string;
    scoringFrameworkId: string;
    scoringFrameworkName: string;
    taScore: number | null;
    computedAt: string | null;
    replacedAt: string;
    metricScores: { id: string; name: string; weight: number; achievedScore: number | null }[];
  }[];
};

export type GetFrameworkScoreHistoryVars = {
  piPeriodId: string;
  projectId: string;
};
