import type { UserRole } from '@core/types/user.types';
import type { IconName } from '@shared/components/icon/icon.component';

export interface NavItem {
  readonly label: string;
  readonly route: string;
  readonly iconSrc?: string;
  readonly iconName?: IconName;
  readonly allowedRoles?: readonly UserRole[];
}
