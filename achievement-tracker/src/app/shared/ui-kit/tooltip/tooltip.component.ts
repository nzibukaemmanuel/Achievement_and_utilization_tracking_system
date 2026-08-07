import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';

export type TooltipPosition = 'top' | 'bottom' | 'left' | 'right';

const GAP = 16;
/** Minimum gap kept between the tooltip box and the viewport edge when clamping. */
const VIEWPORT_MARGIN = 8;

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
  public readonly position = input<TooltipPosition>('top');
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

  protected readonly wrapperClass = computed(() => {
    const transforms: Record<TooltipPosition, string> = {
      top: 'flex flex-col -translate-x-1/2 -translate-y-full',
      bottom: 'flex flex-col -translate-x-1/2',
      left: 'flex flex-row -translate-x-full -translate-y-1/2',
      right: 'flex flex-row -translate-y-1/2',
    };
    return `pointer-events-none fixed z-50 drop-shadow-sm ${transforms[this.position()]}`;
  });

  protected readonly arrowClass = computed(() => {
    const arrows: Record<TooltipPosition, string> = {
      top: 'mx-auto h-0 w-0 border-x-8 border-t-8 border-x-transparent border-t-brandBase-50',
      bottom: 'mx-auto h-0 w-0 border-x-8 border-b-8 border-x-transparent border-b-brandBase-50',
      left: 'my-auto h-0 w-0 border-y-8 border-l-8 border-y-transparent border-l-brandBase-50',
      right: 'my-auto h-0 w-0 border-y-8 border-r-8 border-y-transparent border-r-brandBase-50',
    };
    return arrows[this.position()];
  });

  protected readonly arrowAfter = computed(
    () => this.position() === 'top' || this.position() === 'left',
  );

  private readonly _el = inject(ElementRef);
  private readonly _injector = inject(Injector);
  private readonly _boxEl = viewChild<ElementRef<HTMLElement>>('tooltipBox');

  constructor() {
    const onScroll = () => this.hoverVisible.set(false);
    document.addEventListener('scroll', onScroll, true);
    inject(DestroyRef).onDestroy(() => document.removeEventListener('scroll', onScroll, true));

    effect(() => {
      if (this.resolvedVisible() && this.externalPosition() === undefined) {
        this.updatePosition();
      }
    });
  }

  private updatePosition(): void {
    const rect = (this._el.nativeElement as HTMLElement).getBoundingClientRect();
    let top: number;
    let left: number;
    switch (this.position()) {
      case 'bottom':
        top = rect.bottom + GAP;
        left = rect.left + rect.width / 2;
        break;
      case 'left':
        top = rect.top + rect.height / 2;
        left = rect.left - GAP;
        break;
      case 'right':
        top = rect.top + rect.height / 2;
        left = rect.right + GAP;
        break;
      default: // top
        top = rect.top - GAP;
        left = rect.left + rect.width / 2;
    }
    this.hoverPosition.set({ top, left });
  }

  protected show(): void {
    if (this.externalVisible() !== undefined) return;
    this.updatePosition();
    this.hoverVisible.set(true);

    afterNextRender(() => this.clampToViewport(), { injector: this._injector });
  }

  private clampToViewport(): void {
    const box = this._boxEl()?.nativeElement;
    if (!box) return;
    const rect = box.getBoundingClientRect();

    let deltaX = 0;
    if (rect.left < VIEWPORT_MARGIN) {
      deltaX = VIEWPORT_MARGIN - rect.left;
    } else if (rect.right > window.innerWidth - VIEWPORT_MARGIN) {
      deltaX = window.innerWidth - VIEWPORT_MARGIN - rect.right;
    }

    let deltaY = 0;
    if (rect.top < VIEWPORT_MARGIN) {
      deltaY = VIEWPORT_MARGIN - rect.top;
    } else if (rect.bottom > window.innerHeight - VIEWPORT_MARGIN) {
      deltaY = window.innerHeight - VIEWPORT_MARGIN - rect.bottom;
    }

    if (deltaX !== 0 || deltaY !== 0) {
      this.hoverPosition.update((pos) => ({ top: pos.top + deltaY, left: pos.left + deltaX }));
    }
  }
}
