import { PiStatus } from '@core/types/pi.types';
import { PageInput, FilterById, GqlPage } from './gql-page.types';

export type Employee = {
  id: string;
  fullName: string;
  seniorityLevel: string | null;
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

export type Project = {
  id: string;
  externalId: string | null;
  name: string;
  clientName: string | null;
  type: string | null;
  bonusEligibility: string | null;
  status: string | null;
  createdAt: string | null;
  updatedAt: string | null;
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
