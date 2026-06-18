import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';

export type BreadcrumbItem = {
  readonly label: string;
  readonly routerLink?: string;
  readonly queryParams?: Record<string, string>;
};

@Component({
  selector: 'auts-breadcrumb',
  imports: [IconComponent, RouterLink],
  templateUrl: './breadcrumb.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BreadcrumbComponent {
  public readonly items = input.required<BreadcrumbItem[]>();
}
