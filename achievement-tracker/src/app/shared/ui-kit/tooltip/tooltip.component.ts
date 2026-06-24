import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';

@Component({
  selector: 'auts-tooltip',
  templateUrl: './tooltip.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'inline-flex',
    '(mouseenter)': 'show()',
    '(mouseleave)': 'hoverVisible.set(false)',
  },
})
export class TooltipComponent {
  public readonly text = input.required<string>();
  public readonly subtitle = input<string | undefined>(undefined);
  public readonly externalVisible = input<boolean | undefined>(undefined);
  public readonly externalPosition = input<{ top: number; left: number } | undefined>(undefined);

  protected readonly hoverVisible = signal(false);
  protected readonly hoverPosition = signal<{ top: number; left: number }>({ top: 0, left: 0 });

  protected readonly resolvedVisible = computed(
    () => this.externalVisible() ?? this.hoverVisible(),
  );
  protected readonly resolvedPosition = computed(
    () => this.externalPosition() ?? this.hoverPosition(),
  );

  private readonly el = inject(ElementRef);

  protected show(): void {
    if (this.externalVisible() !== undefined) return;
    const rect = (this.el.nativeElement as HTMLElement).getBoundingClientRect();
    this.hoverPosition.set({ top: rect.top - 8, left: rect.left + rect.width / 2 });
    this.hoverVisible.set(true);
  }
}
