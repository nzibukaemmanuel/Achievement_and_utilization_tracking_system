import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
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
    '(mouseenter)': 'show($event)',
    '(mouseleave)': 'visible.set(false)',
  },
})
export class TooltipComponent {
  public readonly text = input.required<string>();
  protected readonly visible = signal(false);
  protected readonly position = signal<{ top: number; left: number }>({ top: 0, left: 0 });

  private readonly el = inject(ElementRef);

  protected show(_event: MouseEvent): void {
    const rect = (this.el.nativeElement as HTMLElement).getBoundingClientRect();
    this.position.set({
      top: rect.top - 8,
      left: rect.left + rect.width / 2,
    });
    this.visible.set(true);
  }
}
