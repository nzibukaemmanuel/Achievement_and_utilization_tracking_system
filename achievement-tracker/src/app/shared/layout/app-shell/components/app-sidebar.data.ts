import type { NavItem } from '../app-shell.interfaces';

export const DEFAULT_NAV_ITEMS: readonly NavItem[] = [
  { label: 'Dashboard', route: '/dashboard', iconSrc: 'icons/dashboard.svg' },
  { label: 'Resources', route: '/resources', iconSrc: 'icons/projects.svg' },
  { label: 'PI', route: '/pi', iconSrc: 'icons/pi.svg' },
  { label: 'Bonus Calculator', route: '/bonus-calculator', iconName: 'calculator' },
  { label: 'Configurations', route: '/configurations', iconName: 'settings-2' },
  { label: 'Role Management', route: '/role-management', iconSrc: 'icons/role-managements.svg' },
];
