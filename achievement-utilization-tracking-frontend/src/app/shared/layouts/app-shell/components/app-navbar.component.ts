import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { SidebarUiService } from '@core/services/sidebar-ui/sidebar-ui.service';
import { AuthService } from '@core/services/auth/auth.service';
import { ThemeService } from '@core/services/theme/theme.service';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';

@Component({
  selector: 'auts-navbar',
  imports: [ButtonComponent, IconComponent],
  templateUrl: './app-navbar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppNavbarComponent {
  public readonly name = input.required<string>();
  public readonly userRole = input.required<string>();

  protected readonly ui = inject(SidebarUiService);
  protected readonly theme = inject(ThemeService);
  protected readonly initial = computed(() => this.name().charAt(0).toUpperCase());
  protected readonly dropdownOpen = signal(false);

  private readonly auth = inject(AuthService);

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    if (!(event.target as HTMLElement).closest('[data-dropdown]')) {
      this.dropdownOpen.set(false);
    }
  }

  protected toggleDropdown(): void {
    this.dropdownOpen.update((open) => !open);
  }

  protected logout(): void {
    this.auth.logout();
  }
}
