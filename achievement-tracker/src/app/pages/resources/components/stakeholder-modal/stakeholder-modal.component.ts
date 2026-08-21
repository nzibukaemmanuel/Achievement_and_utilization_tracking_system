import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { ModalComponent } from '@shared/ui-kit/modal/modal.component';
import { validateStakeholderEmailFormat } from '@helpers/email.validators';

export type StakeholderFormResult = { email: string };

@Component({
  selector: 'auts-stakeholder-modal',
  imports: [ModalComponent],
  templateUrl: './stakeholder-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StakeholderModalComponent {
  public readonly emailValidator = input<(email: string) => string | null>(() => null);

  public readonly saved = output<StakeholderFormResult>();
  public readonly cancelled = output<void>();

  protected readonly touched = signal(false);

  protected readonly email = signal('');

  protected readonly emailError = computed(() => {
    const formatError = validateStakeholderEmailFormat(this.email());
    if (formatError) return formatError;
    return this.emailValidator()(this.email().trim());
  });

  protected readonly canSave = computed(() => this.emailError() === null);

  protected onConfirm(): void {
    this.touched.set(true);
    if (!this.canSave()) return;
    this.saved.emit({
      email: this.email().trim(),
    });
  }

  protected onCancel(): void {
    this.cancelled.emit();
  }
}
