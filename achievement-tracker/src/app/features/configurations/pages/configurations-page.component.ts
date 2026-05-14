import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Blocks, ChevronDown, LucideAngularModule, Plus, Search } from 'lucide-angular';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';

@Component({
  selector: 'auts-configurations-page',
  imports: [LucideAngularModule, EmptyStateComponent, RouterLink],
  templateUrl: './configurations-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfigurationsPageComponent {
  protected readonly Blocks = Blocks;
  protected readonly Plus = Plus;
  protected readonly Search = Search;
  protected readonly ChevronDown = ChevronDown;

  private readonly router = inject(Router);

  protected addConfiguration(): void {
    void this.router.navigate(['/configurations/new']);
  }
}
