import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import type { IconName } from '@shared/components/icon/icon.component';

@Component({
  selector: 'auts-add-modal',
  imports: [IconComponent],
  templateUrl: './add-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddModalComponent {
  public readonly title = input.required<string>();
  public readonly confirmLabel = input<string>('Add');
  public readonly confirmIcon = input<IconName | ''>('');
  public readonly custom = input(false, { transform: booleanAttribute });
  public readonly isValid = input<boolean>(true);
  public readonly label = input<string>('');
  public readonly placeholder = input<string>('');
  public readonly validator = input<(value: string) => string | null>();

  public readonly confirmed = output<string>();
  public readonly cancelled = output<void>();

  protected readonly value = signal('');
  protected readonly touched = signal(false);
  protected readonly confirmIconName = computed<IconName>(() => {
    const icon = this.confirmIcon();
    if (icon === '') return 'arrow-right';
    return icon;
  });

  protected readonly error = computed(() => {
    if (this.custom()) return null;
    const validate = this.validator();
    if (validate) return validate(this.value());
    const label = this.label().trim() || 'Value';
    return this.value().trim() ? null : `${label} is required.`;
  });

  protected readonly canConfirm = computed(() => {
    if (this.custom()) return this.isValid();
    return this.error() === null;
  });

  protected onConfirm(): void {
    this.touched.set(true);
    if (!this.canConfirm()) return;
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
