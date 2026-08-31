import { PiStatus } from '@core/types/pi.types';
import { PageInput, FilterById, GqlPage } from './gql-page.types';
import { Project, ProjectPiHistoryItem } from './project.types';
export type ResourcePageTab =
  | 'projects'
  | 'clock-it'
  | 'employees'
  | 'sonar-projects'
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
  bonusEligibility?: string;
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

export type GetClockItEntriesResponse = {
  clockitEntries: GqlPage<ClockItEntry>;
};

export type GetPiPeriodsResponse = {
  piPeriods: GqlPage<PiPeriod>;
};

export type UpdateProjectBonusEligibilityResponse = {
  updateProjectBonusEligibility: Project;
};

export type SyncClockItEntriesResponse = {
  syncClockitEntries: { message: string };
};

export type UpdateProjectBonusEligibilityVars = {
  id: string;
  bonusEligibility: string;
};

export type SyncClockItEntriesVars = {
  piPeriodId: string;
};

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
