import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { UserService } from '@core/services/user/user.service';
import { UserRole } from '@core/enums/user-role.enum';
import { formatRoleLabel } from '@core/data/role-management.data';
import { SYSTEM_CHALLENGES, SYSTEM_HIGHLIGHTS } from '@core/data/welcome-page.data';
import { AppNavbarComponent } from '@shared/layouts/app-shell/components/app-navbar.component';
import { CardComponent } from '@shared/ui-kit/card/card.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';

@Component({
  selector: 'auts-welcome-page',
  imports: [AppNavbarComponent, CardComponent, IconComponent, ButtonComponent],
  templateUrl: './welcome-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WelcomePageComponent {
  protected readonly user = inject(UserService);

  protected readonly challenges = SYSTEM_CHALLENGES;
  protected readonly highlights = SYSTEM_HIGHLIGHTS;

  protected readonly firstName = computed(() => this.user.fullName().split(' ')[0] || 'there');
  protected readonly formattedRole = computed(() => formatRoleLabel(this.user.role()));
  protected readonly isEmployee = computed(() => this.user.role() === UserRole.Employee);
}
