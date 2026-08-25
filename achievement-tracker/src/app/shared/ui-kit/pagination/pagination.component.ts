import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { FilterOption } from '@core/types/filter-option.types';

@Component({
  selector: 'auts-pagination',
  imports: [IconComponent],
  templateUrl: './pagination.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event.target)',
  },
})
export class PaginationComponent {
  public readonly currentPage = input.required<number>();
  public readonly totalPages = input.required<number>();
  public readonly pageRangeEnd = input.required<number>();
  public readonly totalItems = input.required<number>();
  public readonly pageSize = input.required<number>();
  public readonly pageNumbers = input.required<(number | '...')[]>();
  public readonly pageSizeOptions = input<readonly number[]>([10, 25, 50, 100]);

  public readonly prevClicked = output<void>();
  public readonly nextClicked = output<void>();
  public readonly pageClicked = output<number>();
  public readonly pageSizeChanged = output<number>();

  protected readonly showPagination = computed(
    () => this.totalItems() > Math.min(...this.pageSizeOptions()),
  );

  protected readonly dropdownOpen = signal(false);
  protected readonly selectedPageSizeValue = signal('');
  protected readonly pageSizeFilterOptions = signal<readonly FilterOption[]>([]);
  protected readonly menuPosition = signal<{
    top: number | null;
    bottom: number | null;
    left: number;
    width: number;
  }>({ top: 0, bottom: null, left: 0, width: 0 });

  private readonly _elementRef = inject(ElementRef);
  private readonly _destroyRef = inject(DestroyRef);

  constructor() {
    effect(() => {
      this.selectedPageSizeValue.set(String(this.pageSize()));
    });
    effect(() => {
      this.pageSizeFilterOptions.set(
        this.pageSizeOptions().map((size) => ({ value: String(size), label: `${size} per page` })),
      );
    });

    const onScroll = (): void => {
      if (this.dropdownOpen()) this.dropdownOpen.set(false);
    };
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    this._destroyRef.onDestroy(() => document.removeEventListener('scroll', onScroll, true));
  }

  protected onDocumentClick(target: EventTarget | null): void {
    if (target instanceof Node && !this._elementRef.nativeElement.contains(target)) {
      this.dropdownOpen.set(false);
    }
  }

  protected toggleDropdown(event: MouseEvent): void {
    if (this.dropdownOpen()) {
      this.dropdownOpen.set(false);
      return;
    }
    const button = event.currentTarget as HTMLElement;
    const rect = button.getBoundingClientRect();
    const openUp = window.innerHeight - rect.bottom < 200;
    this.menuPosition.set({
      top: openUp ? null : rect.bottom + 4,
      bottom: openUp ? window.innerHeight - rect.top + 4 : null,
      left: rect.left,
      width: rect.width,
    });
    this.dropdownOpen.set(true);
  }

  protected selectPageSize(value: string): void {
    const size = Number(value);
    this.selectedPageSizeValue.set(value);
    this.dropdownOpen.set(false);
    this.pageSizeChanged.emit(size);
  }

  protected handleEllipsisClick(index: number): void {
    const numbers = this.pageNumbers();
    const next = numbers[index + 1];
    const current = this.currentPage();
    const jump = 3;
    const isBackJump = typeof next === 'number' && next <= current;
    const target = isBackJump
      ? Math.max(1, current - jump)
      : Math.min(this.totalPages(), current + jump);
    this.pageClicked.emit(target);
  }
}
