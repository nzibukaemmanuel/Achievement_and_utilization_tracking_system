import type { FilterOption } from '@shared/types/filter-option';
import type {
  BillabilityStatus,
  Employee,
  EmployeePosition,
  ProjectAssignment,
  ProjectAssignmentStatus,
} from '@resources/types/employee.types';

export const POSITION_FILTER_OPTIONS: FilterOption[] = [
  { value: '', label: 'All positions' },
  { value: 'Expert', label: 'Expert' },
  { value: 'Senior Associate', label: 'Senior Associate' },
  { value: 'Principal', label: 'Principal' },
  { value: 'Junior Associate', label: 'Junior Associate' },
];

function buildAssignment(
  projectName: string,
  status: ProjectAssignmentStatus,
  startDate: string,
  endDate: string,
  capacity: string,
  billabilityStatus: BillabilityStatus,
): ProjectAssignment {
  return { projectName, status, startDate, endDate, capacity, billabilityStatus };
}

const PROJECT_POOL: ProjectAssignment[] = [
  buildAssignment(
    'Telekom Onboarding App',
    'Active',
    '01/04/2026',
    '01/08/2026',
    '50%',
    'Not Billable',
  ),
  buildAssignment('ZebraBox', 'Completed', '01/01/2026', '01/04/2026', '100%', 'Billable'),
  buildAssignment('StellarPay Platform', 'Active', '15/03/2026', '15/09/2026', '75%', 'Billable'),
  buildAssignment('NovaMed Portal', 'Completed', '01/11/2025', '28/02/2026', '50%', 'Not Billable'),
  buildAssignment('CloudSync Dashboard', 'Active', '01/02/2026', '31/07/2026', '100%', 'Billable'),
  buildAssignment('RetailEdge App', 'Completed', '01/08/2025', '31/01/2026', '75%', 'Billable'),
];

function buildAssignments(index: number): ProjectAssignment[] {
  const count = (index % 3) + 1;
  return Array.from({ length: count }, (_, i) => PROJECT_POOL[(index + i) % PROJECT_POOL.length]);
}

function buildInitials(fullName: string): string {
  const parts = fullName.trim().split(' ');
  return parts.length >= 2
    ? `${parts[0][0]}${parts.at(-1)?.[0]}`.toUpperCase()
    : parts[0].slice(0, 2).toUpperCase();
}

function buildEmployee(
  id: string,
  name: string,
  position: EmployeePosition,
  isBillable: boolean,
): Omit<Employee, 'projectAssignments'> {
  return { id, name, initials: buildInitials(name), position, isBillable };
}

export const INITIAL_EMPLOYEES: Employee[] = (
  [
    buildEmployee('emp-001', 'Guy Hawkins', 'Expert', true),
    buildEmployee('emp-002', 'Kristin Watson', 'Senior Associate', true),
    buildEmployee('emp-003', 'Jacob Jones', 'Principal', false),
    buildEmployee('emp-004', 'Leslie Alexander', 'Junior Associate', true),
    buildEmployee('emp-005', 'Theresa Webb', 'Expert', true),
    buildEmployee('emp-006', 'Andrew Garfield', 'Senior Associate', false),
    buildEmployee('emp-007', 'Eleanor Pena', 'Principal', true),
    buildEmployee('emp-008', 'Cameron Williamson', 'Junior Associate', false),
    buildEmployee('emp-009', 'Arlene McCoy', 'Expert', true),
    buildEmployee('emp-010', 'Michael Jordan', 'Senior Associate', true),
    buildEmployee('emp-011', 'Robert Fox', 'Principal', true),
    buildEmployee('emp-012', 'Jane Cooper', 'Junior Associate', false),
    buildEmployee('emp-013', 'Esther Howard', 'Expert', true),
    buildEmployee('emp-014', 'Brooklyn Simmons', 'Senior Associate', true),
    buildEmployee('emp-015', 'Cody Fisher', 'Principal', false),
    buildEmployee('emp-016', 'Savannah Nguyen', 'Junior Associate', true),
    buildEmployee('emp-017', 'Devon Lane', 'Expert', true),
    buildEmployee('emp-018', 'Kathryn Murphy', 'Senior Associate', false),
    buildEmployee('emp-019', 'Ronald Richards', 'Principal', true),
    buildEmployee('emp-020', 'Marvin McKinney', 'Junior Associate', true),
    buildEmployee('emp-021', 'Courtney Henry', 'Expert', false),
    buildEmployee('emp-022', 'Floyd Miles', 'Senior Associate', true),
    buildEmployee('emp-023', 'Bessie Cooper', 'Principal', true),
    buildEmployee('emp-024', 'Annette Black', 'Junior Associate', false),
    buildEmployee('emp-025', 'Darlene Robertson', 'Expert', true),
    buildEmployee('emp-026', 'Jerome Bell', 'Senior Associate', true),
    buildEmployee('emp-027', 'Dianne Russell', 'Principal', false),
    buildEmployee('emp-028', 'Ralph Edwards', 'Junior Associate', true),
    buildEmployee('emp-029', 'Theresa Torres', 'Expert', true),
    buildEmployee('emp-030', 'Albert Flores', 'Senior Associate', false),
    buildEmployee('emp-031', 'Darrell Steward', 'Principal', true),
    buildEmployee('emp-032', 'Amber Walker', 'Junior Associate', true),
    buildEmployee('emp-033', 'Philip Carter', 'Expert', true),
    buildEmployee('emp-034', 'Gloria Wright', 'Senior Associate', false),
    buildEmployee('emp-035', 'Nathan Mitchell', 'Principal', true),
    buildEmployee('emp-036', 'Debbie Bennett', 'Junior Associate', true),
    buildEmployee('emp-037', 'Shane Patterson', 'Expert', false),
    buildEmployee('emp-038', 'Vera Jenkins', 'Senior Associate', true),
    buildEmployee('emp-039', 'Douglas Allen', 'Principal', true),
    buildEmployee('emp-040', 'Carolyn Bailey', 'Junior Associate', false),
    buildEmployee('emp-041', 'Eugene Rivera', 'Expert', true),
    buildEmployee('emp-042', 'Pamela Evans', 'Senior Associate', true),
    buildEmployee('emp-043', 'Gary Coleman', 'Principal', false),
    buildEmployee('emp-044', 'Virginia Reed', 'Junior Associate', true),
    buildEmployee('emp-045', 'Harold Cook', 'Expert', true),
    buildEmployee('emp-046', 'Judy Morgan', 'Senior Associate', false),
    buildEmployee('emp-047', 'Carl Bell', 'Principal', true),
    buildEmployee('emp-048', 'Michelle Gray', 'Junior Associate', true),
    buildEmployee('emp-049', 'Russell James', 'Expert', true),
    buildEmployee('emp-050', 'Stephanie Watson', 'Senior Associate', false),
    buildEmployee('emp-051', 'Keith Brooks', 'Principal', true),
    buildEmployee('emp-052', 'Christine Sanders', 'Junior Associate', true),
    buildEmployee('emp-053', 'Terry Price', 'Expert', false),
    buildEmployee('emp-054', 'Beverly Ross', 'Senior Associate', true),
    buildEmployee('emp-055', 'Alan Henderson', 'Principal', true),
    buildEmployee('emp-056', 'Jacqueline Coleman', 'Junior Associate', false),
    buildEmployee('emp-057', 'Louis Jenkins', 'Expert', true),
    buildEmployee('emp-058', 'Angela Perry', 'Senior Associate', true),
    buildEmployee('emp-059', 'Joe Powell', 'Principal', false),
    buildEmployee('emp-060', 'Sandra Long', 'Junior Associate', true),
    buildEmployee('emp-061', 'Ryan Patterson', 'Expert', true),
    buildEmployee('emp-062', 'Diana Hughes', 'Senior Associate', false),
    buildEmployee('emp-063', 'Dennis Flores', 'Principal', true),
    buildEmployee('emp-064', 'Wanda Washington', 'Junior Associate', true),
    buildEmployee('emp-065', 'Walter Butler', 'Expert', true),
    buildEmployee('emp-066', 'Frances Simmons', 'Senior Associate', false),
    buildEmployee('emp-067', 'Roy Foster', 'Principal', true),
    buildEmployee('emp-068', 'Julie Gonzalez', 'Junior Associate', false),
    buildEmployee('emp-069', 'Arthur Bryant', 'Expert', true),
    buildEmployee('emp-070', 'Donna Alexander', 'Senior Associate', true),
    buildEmployee('emp-071', 'Lawrence Russell', 'Principal', false),
    buildEmployee('emp-072', 'Gloria Griffin', 'Junior Associate', true),
    buildEmployee('emp-073', 'Bruce Diaz', 'Expert', true),
    buildEmployee('emp-074', 'Kathleen Hayes', 'Senior Associate', true),
    buildEmployee('emp-075', 'Willie Myers', 'Principal', false),
    buildEmployee('emp-076', 'Martha Ford', 'Junior Associate', true),
    buildEmployee('emp-077', 'Wayne Hamilton', 'Expert', false),
    buildEmployee('emp-078', 'Lois Hamilton', 'Senior Associate', true),
    buildEmployee('emp-079', 'Henry Graham', 'Principal', true),
    buildEmployee('emp-080', 'Alice Webb', 'Junior Associate', true),
    buildEmployee('emp-081', 'Gerald Gardner', 'Expert', true),
    buildEmployee('emp-082', 'Norma Rivera', 'Senior Associate', false),
    buildEmployee('emp-083', 'Frank Torres', 'Principal', true),
    buildEmployee('emp-084', 'Joyce Crawford', 'Junior Associate', false),
    buildEmployee('emp-085', 'Raymond Wood', 'Expert', true),
    buildEmployee('emp-086', 'Shirley Barnes', 'Senior Associate', true),
    buildEmployee('emp-087', 'Ernest Reyes', 'Principal', true),
    buildEmployee('emp-088', 'Lori Gutierrez', 'Junior Associate', false),
    buildEmployee('emp-089', 'Todd Baker', 'Expert', true),
    buildEmployee('emp-090', 'Heather Chavez', 'Senior Associate', true),
    buildEmployee('emp-091', 'Fred Sullivan', 'Principal', false),
    buildEmployee('emp-092', 'Melissa Turner', 'Junior Associate', true),
    buildEmployee('emp-093', 'Harry Collins', 'Expert', true),
    buildEmployee('emp-094', 'Karen Edwards', 'Senior Associate', false),
    buildEmployee('emp-095', 'Steve Parker', 'Principal', true),
    buildEmployee('emp-096', 'Carol Evans', 'Junior Associate', true),
    buildEmployee('emp-097', 'Edward Stewart', 'Expert', false),
    buildEmployee('emp-098', 'Denise Morris', 'Senior Associate', true),
    buildEmployee('emp-099', 'Roger Sanchez', 'Principal', true),
    buildEmployee('emp-100', 'Gloria Rogers', 'Junior Associate', false),
  ] as Omit<Employee, 'projectAssignments'>[]
).map((employee, index) => ({
  ...employee,
  projectAssignments: buildAssignments(index),
}));
