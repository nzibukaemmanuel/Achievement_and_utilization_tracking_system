import type { LucideIconData } from 'lucide-angular';

export interface NavItem {
  readonly label: string;
  readonly route: string;
  readonly iconSrc?: string;
  readonly iconLucide?: LucideIconData;
}
