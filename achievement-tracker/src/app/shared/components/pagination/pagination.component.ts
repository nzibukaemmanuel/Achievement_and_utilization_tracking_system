import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ButtonComponent } from '@shared/components/button/button.component';

@Component({
  selector: 'auts-pagination',
  imports: [ButtonComponent],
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

  public readonly prevClicked = output<void>();
  public readonly nextClicked = output<void>();
  public readonly pageClicked = output<number>();
}
