import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'auts-spinner',
  host: { class: 'flex items-center justify-center' },
  template: `
    <div
      role="status"
      aria-label="Loading"
      class="animate-spin rounded-full border-brandDarkBlue-100 border-t-brandDarkBlue"
      [class]="classes()"
    ></div>
    <span class="sr-only">Loading…</span>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpinnerComponent {
  public readonly size = input<'sm' | 'md' | 'lg'>('md');

  protected readonly classes = computed(() => {
    const map = {
      sm: 'h-5 w-5 border-2',
      md: 'h-8 w-8 border-3',
      lg: 'h-12 w-12 border-4',
    } as const;
    return map[this.size()];
  });
}
