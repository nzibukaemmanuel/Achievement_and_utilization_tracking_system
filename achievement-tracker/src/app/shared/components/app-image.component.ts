import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';

@Component({
  selector: 'auts-image',
  imports: [NgOptimizedImage],
  template: `
    <img
      [ngSrc]="src()"
      [width]="width()"
      [height]="height()"
      [alt]="alt()"
      [class]="cssClass()"
      [priority]="priority()"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppImageComponent {
  public readonly src = input.required<string>();
  public readonly width = input.required<number>();
  public readonly height = input.required<number>();
  public readonly alt = input.required<string>();
  public readonly cssClass = input<string>('');
  public readonly priority = input<boolean>(false);
}
