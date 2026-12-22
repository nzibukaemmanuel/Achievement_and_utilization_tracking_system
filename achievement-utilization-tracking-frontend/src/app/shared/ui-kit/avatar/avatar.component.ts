import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type AvatarSize = 'sm' | 'md' | 'lg';

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-12 w-12 text-base',
  lg: 'h-16 w-16 text-lg',
};

@Component({
  selector: 'auts-avatar',
  template: `
    <div
      class="flex shrink-0 items-center justify-center rounded-full border border-brandGray-100 bg-brandGray-50 font-inter font-medium text-brandDarkBlue-800"
      [class]="sizeClasses"
      aria-hidden="true"
    >
      {{ initials() }}
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvatarComponent {
  public readonly initials = input.required<string>();
  public readonly size = input<AvatarSize>('md');

  protected get sizeClasses(): string {
    return SIZE_CLASSES[this.size()];
  }
}
