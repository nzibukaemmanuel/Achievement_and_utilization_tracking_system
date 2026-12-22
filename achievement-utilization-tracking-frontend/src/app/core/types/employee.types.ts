/** Display-layer employee types — produced by EmployeesService after mapping GQL responses. */

export type EmployeePosition = 'Expert' | 'Senior Associate' | 'Principal' | 'Junior Associate';
export type ProjectAssignmentStatus = 'Active' | 'Inactive';
export type BillabilityStatus = 'Billable' | 'Not Billable' | 'Not Set';
export type Country = 'Ghana' | 'Rwanda';

export interface ProjectAssignment {
  readonly id: string;
  readonly projectName: string;
  readonly status: ProjectAssignmentStatus;
  readonly startDate: string;
  readonly endDate: string;
  readonly capacity: string;
  readonly billabilityStatus: BillabilityStatus;
}

export interface Employee {
  readonly id: string;
  readonly name: string;
  readonly initials: string;
  readonly position: { id: string; name: string } | null;
  readonly country: Country;
  readonly projectAssignments: ProjectAssignment[];
}
