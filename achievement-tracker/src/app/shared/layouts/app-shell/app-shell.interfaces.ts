import type { UserRole } from '@core/types/user.types';
import type { IconName } from '@shared/ui-kit/icon/icon.component';

export interface NavItem {
  readonly label: string;
  readonly route: string;
  readonly iconSrc?: string;
  readonly iconName?: IconName;
  readonly allowedRoles?: readonly UserRole[];
}
