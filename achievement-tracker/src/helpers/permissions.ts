import { UserRole } from '@core/types/user.types';

export const ADMIN_ONLY: readonly UserRole[] = [UserRole.Admin];
export const ADMIN_AND_DELIVERY_COACH: readonly UserRole[] = [
  UserRole.Admin,
  UserRole.DeliveryCoach,
];
export const DELIVERY_COACH_ONLY: readonly UserRole[] = [UserRole.DeliveryCoach, UserRole.Admin];
export const ADMIN_AND_STAFFING: readonly UserRole[] = [UserRole.Admin, UserRole.StaffingTeam];
export const ADMIN_DC_AND_STAFFING: readonly UserRole[] = [
  UserRole.Admin,
  UserRole.DeliveryCoach,
  UserRole.StaffingTeam,
];
export const FINANCE_ONLY: readonly UserRole[] = [UserRole.Finance];
export const ADMIN_AND_FINANCE: readonly UserRole[] = [UserRole.Admin, UserRole.Finance];
export const ADMIN_DELIVERY_COACH_AND_FINANCE: readonly UserRole[] = [
  UserRole.Admin,
  UserRole.DeliveryCoach,
  UserRole.Finance,
];
export const ADMIN_STAFFING_AND_FINANCE: readonly UserRole[] = [
  UserRole.Admin,
  UserRole.StaffingTeam,
  UserRole.Finance,
];
export const MANAGEMENT_ONLY: readonly UserRole[] = [
  UserRole.Admin,
  UserRole.DeliveryCoach,
  UserRole.StaffingTeam,
  UserRole.Finance,
];
export const STAKEHOLDER_ONLY: readonly UserRole[] = [UserRole.Stakeholder];

export function hasRole(userRole: string, allowedRoles: readonly string[]): boolean {
  return allowedRoles.includes(userRole);
}

export function getHomeRoute(role: string): string {
  if (role === UserRole.Stakeholder) return '/my-surveys';
  if (role === UserRole.Employee) return '/welcome';
  return '/dashboard';
}
