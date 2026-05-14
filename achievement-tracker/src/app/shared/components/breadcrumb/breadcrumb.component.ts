import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ChevronRight, LucideAngularModule } from 'lucide-angular';

export type BreadcrumbItem = {
  readonly label: string;
  readonly routerLink?: string;
};

@Component({
  selector: 'auts-breadcrumb',
  imports: [LucideAngularModule, RouterLink],
  templateUrl: './breadcrumb.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BreadcrumbComponent {
  public readonly items = input.required<BreadcrumbItem[]>();

  protected readonly ChevronRight = ChevronRight;
}
