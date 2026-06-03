import type { UserRole } from '@core/types/user.types';

export const ADMIN_ONLY: readonly UserRole[] = ['ADMIN'];
export const ADMIN_AND_DELIVERY_COACH: readonly UserRole[] = ['ADMIN', 'DELIVERY_COACH'];
export const DELIVERY_COACH_ONLY: readonly UserRole[] = ['DELIVERY_COACH', 'ADMIN'];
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
