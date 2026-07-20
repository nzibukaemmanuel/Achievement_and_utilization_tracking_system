import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { ModalComponent } from '@shared/ui-kit/modal/modal.component';
import { validateEmailFormat } from '@helpers/email.validators';
import type { Stakeholder } from '@core/types/stakeholder.types';

export type StakeholderFormResult = { name: string; email: string; title?: string };

@Component({
  selector: 'auts-stakeholder-modal',
  imports: [ModalComponent],
  templateUrl: './stakeholder-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StakeholderModalComponent implements OnInit {
  public readonly stakeholder = input<Stakeholder | null>(null);
  public readonly emailValidator = input<(email: string) => string | null>(() => null);

  public readonly saved = output<StakeholderFormResult>();
  public readonly cancelled = output<void>();

  protected readonly isEditMode = computed(() => this.stakeholder() !== null);
  protected readonly touched = signal(false);

  protected readonly name = signal('');
  protected readonly email = signal('');
  protected readonly title = signal('');

  protected readonly nameError = computed(() => (this.name().trim() ? null : 'Name is required.'));

  protected readonly emailError = computed(() => {
    const formatError = validateEmailFormat(this.email());
    if (formatError) return formatError;
    return this.emailValidator()(this.email().trim());
  });

  protected readonly canSave = computed(
    () => this.nameError() === null && this.emailError() === null,
  );

  public ngOnInit(): void {
    const stakeholder = this.stakeholder();
    if (!stakeholder) return;
    this.name.set(stakeholder.name);
    this.email.set(stakeholder.email);
    this.title.set(stakeholder.title ?? '');
  }

  protected onConfirm(): void {
    this.touched.set(true);
    if (!this.canSave()) return;
    this.saved.emit({
      name: this.name().trim(),
      email: this.email().trim(),
      title: this.title().trim() || undefined,
    });
  }

  protected onCancel(): void {
    this.cancelled.emit();
  }
}
