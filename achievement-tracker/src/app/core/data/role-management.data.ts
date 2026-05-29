import { type TemplateRef } from '@angular/core';
import type { FilterOption } from '@shared/components/dropdown-filter/dropdown-filter.component';
import type { RoleAssignment } from '@core/types/role-management.types';
import type { TableColumn } from '@shared/components/table/table.component';

export const ROLE_LABELS: Record<string, string> = {
  admin: 'Admin',
  coach: 'Delivery Coach',
  manager: 'Manager',
  hr: 'HR',
  finance: 'Finance',
  staffing: 'Staffing Team',
};

export const ROLE_OPTIONS: FilterOption[] = [
  { value: '', label: 'Role' },
  { value: 'admin', label: 'Admin' },
  { value: 'coach', label: 'Delivery Coach' },
  { value: 'manager', label: 'Manager' },
  { value: 'hr', label: 'HR' },
  { value: 'finance', label: 'Finance' },
  { value: 'staffing', label: 'Staffing Team' },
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
