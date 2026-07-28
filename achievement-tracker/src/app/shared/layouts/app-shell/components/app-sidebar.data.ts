import {
  ADMIN_AND_DELIVERY_COACH,
  ADMIN_DC_AND_STAFFING,
  ADMIN_STAFFING_AND_FINANCE,
  MANAGEMENT_ONLY,
} from '@helpers/permissions';
import type { NavItem } from '../app-shell.interfaces';

export const DEFAULT_NAV_ITEMS: readonly NavItem[] = [
  {
    label: 'Dashboard',
    route: '/dashboard',
    iconSrc: 'icons/dashboard.svg',
    allowedRoles: MANAGEMENT_ONLY,
  },
  {
    label: 'Resources',
    route: '/resources',
    iconSrc: 'icons/projects.svg',
    allowedRoles: ADMIN_DC_AND_STAFFING,
  },
  {
    label: 'Program Increment',
    route: '/pi',
    iconSrc: 'icons/pi.svg',
    allowedRoles: ADMIN_AND_DELIVERY_COACH,
  },
  {
    label: 'Utilization Period',
    route: '/utilization-period',
    iconSrc: 'icons/bonus-period.svg',
    allowedRoles: ADMIN_STAFFING_AND_FINANCE,
  },
  {
    label: 'Bonus Calculator',
    route: '/bonus-calculator',
    iconName: 'calculator',
    allowedRoles: ADMIN_STAFFING_AND_FINANCE,
  },
  {
    label: 'Configurations',
    route: '/configurations',
    iconName: 'settings-2',
    allowedRoles: ADMIN_DC_AND_STAFFING,
  },
];
