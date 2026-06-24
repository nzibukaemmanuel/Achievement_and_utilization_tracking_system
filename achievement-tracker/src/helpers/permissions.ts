import type { UserRole } from '@core/types/user.types';

export const ADMIN_ONLY: readonly UserRole[] = ['ADMIN'];
export const ADMIN_AND_DELIVERY_COACH: readonly UserRole[] = ['ADMIN', 'DELIVERY_COACH'];
export const DELIVERY_COACH_ONLY: readonly UserRole[] = ['DELIVERY_COACH', 'ADMIN'];
export const ADMIN_AND_STAFFING: readonly UserRole[] = ['ADMIN', 'STAFFING_TEAM'];
export const ADMIN_DC_AND_STAFFING: readonly UserRole[] = [
  'ADMIN',
  'DELIVERY_COACH',
  'STAFFING_TEAM',
];
export const FINANCE_ONLY: readonly UserRole[] = ['FINANCE'];
export const ADMIN_STAFFING_AND_FINANCE: readonly UserRole[] = ['ADMIN', 'STAFFING_TEAM', 'FINANCE'];
export const ADMIN_DC_STAFFING_AND_HR: readonly UserRole[] = [
  'ADMIN',
  'DELIVERY_COACH',
  'STAFFING_TEAM',
  'HR',
];

export const MANAGEMENT_ONLY: readonly UserRole[] = [
  'ADMIN',
  'DELIVERY_COACH',
  'STAFFING_TEAM',
  'HR',
  'FINANCE',
];

export function hasRole(userRole: string, allowedRoles: readonly string[]): boolean {
  return allowedRoles.includes(userRole);
}
