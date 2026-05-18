import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { SidebarUiService } from '@core/services/sidebar-ui.service';
import { IconComponent } from '@shared/components/icon/icon.component';

@Component({
  selector: 'auts-navbar',
  imports: [IconComponent],
  templateUrl: './app-navbar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppNavbarComponent {
  public readonly name = input.required<string>();
  public readonly userRole = input.required<string>();

  protected readonly ui = inject(SidebarUiService);

  protected readonly initial = computed(() => this.name().charAt(0).toUpperCase());
}
