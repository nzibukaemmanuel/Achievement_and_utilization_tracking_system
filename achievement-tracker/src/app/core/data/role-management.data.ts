import { type TemplateRef } from '@angular/core';
import type { FilterOption } from '@shared/components/dropdown-filter/dropdown-filter.component';
import type { RoleAssignment } from '@core/types/role-management.types';
import type { TableColumn } from '@shared/components/table/table.component';

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Admin',
  DELIVERY_COACH: 'Delivery Coach',
  STAFFING_TEAM: 'Staffing Team',
  HR: 'HR',
  FINANCE: 'Finance',
  EMPLOYEE: 'Employee',
};

export const ROLE_OPTIONS: FilterOption[] = [
  { value: '', label: 'Role' },
  { value: 'ADMIN', label: 'Admin' },
  { value: 'DELIVERY_COACH', label: 'Delivery Coach' },
  { value: 'STAFFING_TEAM', label: 'Staffing Team' },
  { value: 'HR', label: 'HR' },
  { value: 'FINANCE', label: 'Finance' },
  { value: 'EMPLOYEE', label: 'Employee' },
];

export const ROLE_MANAGEMENT_PAGE_SIZE = 10;

export function formatRoleLabel(role: string): string {
  return ROLE_LABELS[role] ?? role;
}

export function createRoleManagementColumns(
  userCellTemplate: TemplateRef<{ $implicit: RoleAssignment }>,
  actionCellTemplate: TemplateRef<{ $implicit: RoleAssignment }>,
): TableColumn<RoleAssignment>[] {
  return [
    {
      kind: 'template',
      header: 'User',
      templateRef: userCellTemplate,
      colWidth: 'w-[336px]',
    },
    {
      kind: 'text',
      header: 'Role',
      cell: (item) => formatRoleLabel(item.role),
      colWidth: 'w-[189px]',
    },
    {
      kind: 'text',
      header: 'Assigned At',
      cell: (item) => item.assignedAt,
      colWidth: 'w-[189px]',
    },
    {
      kind: 'text',
      header: 'Assigned By',
      cell: (item) => item.assignedBy,
      colWidth: 'w-[189px]',
    },
    {
      kind: 'template',
      header: 'Action',
      templateRef: actionCellTemplate,
      colWidth: 'w-[189px]',
    },
  ];
}
