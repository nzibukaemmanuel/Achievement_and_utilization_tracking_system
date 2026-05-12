import { Calculator, Settings2 } from 'lucide-angular';
import type { NavItem } from '../app-shell.interfaces';

export const DEFAULT_NAV_ITEMS: readonly NavItem[] = [
  { label: 'Dashboard', route: '/dashboard', iconSrc: 'icons/dashboard.svg' },
  { label: 'Resources', route: '/projects', iconSrc: 'icons/projects.svg' },
  { label: 'PI', route: '/pi', iconSrc: 'icons/pi.svg' },
  { label: 'Bonus Calculator', route: '/bonus-calculator', iconLucide: Calculator },
  { label: 'Configurations', route: '/configurations', iconLucide: Settings2 },
];
