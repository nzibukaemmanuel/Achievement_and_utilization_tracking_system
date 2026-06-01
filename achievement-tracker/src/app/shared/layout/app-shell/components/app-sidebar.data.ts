import { ADMIN_AND_DELIVERY_COACH, ADMIN_ONLY, MANAGEMENT_ONLY } from '@core/utils/permissions';
import type { NavItem } from '../app-shell.interfaces';

export const DEFAULT_NAV_ITEMS: readonly NavItem[] = [
  { label: 'Dashboard', route: '/dashboard', iconSrc: 'icons/dashboard.svg' },
  {
    label: 'Resources',
    route: '/resources',
    iconSrc: 'icons/projects.svg',
    allowedRoles: MANAGEMENT_ONLY,
  },
  { label: 'PI', route: '/pi', iconSrc: 'icons/pi.svg', allowedRoles: MANAGEMENT_ONLY },
  {
    label: 'Bonus Calculator',
    route: '/bonus-calculator',
    iconName: 'calculator',
    allowedRoles: MANAGEMENT_ONLY,
  },
  {
    label: 'Configurations',
    route: '/configurations',
    iconName: 'settings-2',
    allowedRoles: ADMIN_AND_DELIVERY_COACH,
  },
  {
    label: 'Role Management',
    route: '/role-management',
    iconSrc: 'icons/role-managements.svg',
    allowedRoles: ADMIN_ONLY,
  },
];
