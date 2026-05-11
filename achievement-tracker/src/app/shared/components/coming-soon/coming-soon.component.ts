import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Hammer, LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'auts-coming-soon',
  imports: [LucideAngularModule],
  template: `
    <section
      [attr.aria-label]="title() + ' — coming soon'"
      class="flex h-full min-h-96 flex-col items-center justify-center gap-4 p-4 text-center sm:p-6"
    >
      <div
        class="flex h-16 w-16 items-center justify-center rounded-full bg-lightBlue-100 text-brandDarkBlue"
        aria-hidden="true"
      >
        <lucide-icon [img]="Hammer" [size]="32" />
      </div>

      <div class="flex flex-col items-center gap-2">
        <h1 class="font-poppins text-xl font-bold text-brandDarkBlue-800 sm:text-2xl">
          {{ title() }} — coming soon
        </h1>
        <p class="max-w-md font-inter text-sm text-brandDarkBlue-400 sm:text-base">
          {{ description() }}
        </p>
      </div>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComingSoonComponent {
  public readonly title = input.required<string>();
  public readonly description = input.required<string>();

  protected readonly Hammer = Hammer;
}
