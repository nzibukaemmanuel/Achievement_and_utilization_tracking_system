import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NgClass } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { UserService } from '@core/services/user/user.service';
import { ADMIN_ONLY, hasRole } from '@helpers/permissions';

@Component({
  selector: 'auts-configurations-shell',
  imports: [NgClass, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './configurations-shell.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfigurationsShellComponent {
  private readonly userService = inject(UserService);
  protected readonly isAdmin = computed(() => hasRole(this.userService.role(), ADMIN_ONLY));
}
