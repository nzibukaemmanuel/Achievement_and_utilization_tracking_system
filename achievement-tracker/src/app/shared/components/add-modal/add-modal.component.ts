import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';

@Component({
  selector: 'auts-add-modal',
  imports: [],
  templateUrl: './add-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddModalComponent {
  // Public inputs
  public readonly title = input.required<string>();
  public readonly label = input.required<string>();
  public readonly placeholder = input<string>('');
  public readonly confirmLabel = input<string>('Add');
  public readonly validator = input<(value: string) => string | null>();

  // Public outputs
  public readonly confirmed = output<string>();
  public readonly cancelled = output<void>();

  // Protected fields
  protected readonly value = signal('');
  protected readonly touched = signal(false);

  protected readonly error = computed(() => {
    const validate = this.validator();
    if (validate) return validate(this.value());
    return this.value().trim() ? null : `${this.label()} is required.`;
  });

  protected readonly isValid = computed(() => this.error() === null);

  protected onConfirm(): void {
    this.touched.set(true);
    if (!this.isValid()) return;
    this.confirmed.emit(this.value().trim());
    this.value.set('');
    this.touched.set(false);
  }

  protected onCancel(): void {
    this.value.set('');
    this.touched.set(false);
    this.cancelled.emit();
  }
}
