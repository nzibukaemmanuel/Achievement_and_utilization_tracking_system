export type ResourcePageTab = 'projects' | 'clock-it' | 'employees';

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

export interface Resource {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly role: ResourceRole;
  readonly department: string;
  readonly utilizationRate: number;
  readonly status: ResourceStatus;
  readonly joinedAt: string;
}

export interface ResourceStats {
  readonly totalResources: number;
  readonly activeResources: number;
  readonly onLeaveResources: number;
  readonly averageUtilization: number;
}
