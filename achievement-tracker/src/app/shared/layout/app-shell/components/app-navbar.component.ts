import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { LucideAngularModule, Menu } from 'lucide-angular';
import { SidebarUiService } from '@core/services/sidebar-ui.service';

@Component({
  selector: 'auts-navbar',
  imports: [LucideAngularModule],
  templateUrl: './app-navbar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppNavbarComponent {
  public readonly name = input.required<string>();
  public readonly userRole = input.required<string>();

  protected readonly ui = inject(SidebarUiService);
  protected readonly Menu = Menu;

  protected readonly initial = computed(() => this.name().charAt(0).toUpperCase());
}
