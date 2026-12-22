import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type BadgeColor = 'green' | 'lightBlue' | 'gray' | 'purple' | 'orange' | 'red';

const COLOR_CLASSES: Record<BadgeColor, string> = {
  green: 'border-green-200 bg-green-50 text-green-800',
  lightBlue: 'border-lightBlue-100 bg-lightBlue-50 text-lightBlue-800',
  gray: 'border-brandDarkBlue-100 bg-brandGray-50 text-brandDarkBlue-800',
  purple: 'border-purple-100 bg-purple-50 text-purple-800',
  orange: 'border-brandOrange-100 bg-brandOrange-50 text-brandOrange-800',
  red: 'border-brandError-100 bg-brandError-50 text-brandError-800',
};

@Component({
  selector: 'auts-badge',
  template: `
    <span
      class="inline-flex items-center rounded-md border px-3 py-0.5 font-inter text-sm font-medium"
      [class]="colorClasses"
    >
      {{ label() }}
    </span>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BadgeComponent {
  public readonly label = input.required<string>();
  public readonly color = input<BadgeColor>('gray');

  protected get colorClasses(): string {
    return COLOR_CLASSES[this.color()];
  }
}
