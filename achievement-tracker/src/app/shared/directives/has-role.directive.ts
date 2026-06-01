import { Directive, Input, TemplateRef, ViewContainerRef, effect, inject } from '@angular/core';
import { UserService } from '@core/services/user/user.service';
import { hasRole } from '@core/utils/permissions';

@Directive({
  selector: '[autsHasRole]',
  standalone: true,
})
export class HasRoleDirective {
  private readonly userService = inject(UserService);
  private readonly vcr = inject(ViewContainerRef);
  private readonly templateRef = inject(TemplateRef<unknown>);

  private allowedRoles: readonly string[] = [];
  private hasView = false;

  constructor() {
    effect(() => {
      const role = this.userService.role();
      // While role is still loading (empty string), show the element to avoid flash of empty UI.
      const show = !role || hasRole(role, this.allowedRoles);
      if (show && !this.hasView) {
        this.vcr.createEmbeddedView(this.templateRef);
        this.hasView = true;
      } else if (!show && this.hasView) {
        this.vcr.clear();
        this.hasView = false;
      }
    });
  }

  @Input() public set autsHasRole(roles: readonly string[]) {
    this.allowedRoles = roles;
  }
}
