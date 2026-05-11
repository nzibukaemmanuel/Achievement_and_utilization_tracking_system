import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';

@Component({
  selector: 'auts-empty-state',
  imports: [NgOptimizedImage],
  host: { class: 'flex flex-1 flex-col' },
  template: `
    <section
      [attr.aria-label]="title()"
      class="flex w-full flex-1 flex-col items-center justify-center gap-3.5 bg-brandBase-50 px-6 py-12 text-center sm:px-12"
    >
      <img
        [ngSrc]="illustrationSrc()"
        [width]="illustrationWidth()"
        [height]="illustrationHeight()"
        alt=""
        aria-hidden="true"
        priority
      />

      <div class="flex w-full flex-col gap-1">
        <h2 class="font-poppins text-sm font-medium text-brandDarkBlue-800">
          {{ title() }}
        </h2>
        <p class="font-inter text-[9.1875px] font-normal text-brandDarkBlue-400">
          {{ description() }}
        </p>
      </div>

      <!-- Slot for a primary CTA the consumer can drop in. -->
      <ng-content />
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyStateComponent {
  public readonly title = input.required<string>();
  public readonly description = input.required<string>();
  public readonly illustrationSrc = input.required<string>();
  public readonly illustrationWidth = input<number>(172);
  public readonly illustrationHeight = input<number>(127);
}
