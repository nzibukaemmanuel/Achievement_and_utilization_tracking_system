import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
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

  protected readonly selectedPageSizeValue = signal('');
  protected readonly pageSizeFilterOptions = signal<readonly FilterOption[]>([]);

  constructor() {
    effect(() => {
      this.selectedPageSizeValue.set(String(this.pageSize()));
    });
    effect(() => {
      this.pageSizeFilterOptions.set(
        this.pageSizeOptions().map((size) => ({ value: String(size), label: `${size} per page` })),
      );
    });
  }

  protected onPageSizeChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.selectedPageSizeValue.set(value);
    this.pageSizeChanged.emit(Number(value));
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
