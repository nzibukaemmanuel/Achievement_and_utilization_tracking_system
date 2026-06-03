import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { ThemeService } from '@core/services/theme/theme.service';

@Component({
  selector: 'auts-root',
  imports: [RouterOutlet, IconComponent],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  constructor() {
    // Guarantees ThemeService constructs — and applies .dark to <html> —
    // before any route or child component renders, including sign-in.
    inject(ThemeService);
  }
}
