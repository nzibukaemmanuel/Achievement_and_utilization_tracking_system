import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'auts-confirm-delete-modal',
  templateUrl: './confirm-delete-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDeleteModalComponent {
  public readonly message = input.required<string>();

  public readonly confirmed = output<void>();
  public readonly cancelled = output<void>();
}
