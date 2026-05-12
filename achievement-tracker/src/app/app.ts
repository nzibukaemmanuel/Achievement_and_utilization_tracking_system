import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LucideAngularModule, Monitor } from 'lucide-angular';

@Component({
  selector: 'auts-root',
  imports: [RouterOutlet, LucideAngularModule],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly Monitor = Monitor;
}
