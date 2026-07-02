import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  ElementRef,
  input,
  model,
  inject,
  output,
  signal,
} from '@angular/core';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import type { IconName } from '@shared/ui-kit/icon/icon.component';
import type { FilterOption } from '@core/types/filter-option.types';
import { DropdownFilterComponent } from '@shared/ui-kit/dropdown-filter/dropdown-filter.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';

export type AddModalVariant = 'default' | 'role-assignment' | 'add-user' | 'bonus-detail';
export type BonusDetailRow = { month: string; maxBonus: string; bonus: string };

@Component({
  selector: 'auts-add-modal',
  imports: [ButtonComponent, IconComponent, DropdownFilterComponent, SpinnerComponent],
  templateUrl: './add-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'onCancel()',
    '(document:keydown.tab)': 'trapFocus($event)',
    role: 'dialog',
    'aria-modal': 'true',
  },
})
export class AddModalComponent {
  public readonly title = input.required<string>();
  public readonly variant = input<AddModalVariant>('default');
  public readonly confirmLabel = input<string>('Add');
  public readonly roleConfirmLabel = input<string>('Add role');
  public readonly confirmIcon = input<IconName | ''>('');
  public readonly custom = input(false, { transform: booleanAttribute });
  public readonly isValid = input<boolean>(true);
  public readonly dialogClass = input<string>('w-145');
  public readonly label = input<string>('');
  public readonly placeholder = input<string>('');
  public readonly validator = input<(value: string) => string | null>();
  public readonly roleOptions = input<readonly FilterOption[]>([]);
  public readonly userInitials = input<string>('');
  public readonly userName = input<string>('');
  public readonly userEmail = input<string>('');
  public readonly currentRole = input<string>('');
  public readonly currentRoleLabel = input<string>('Current role');
  public readonly newRoleLabel = input<string>('New role');
  public readonly newRolePlaceholder = input<string>('Select a role');
  public readonly roleHint = input<string>('New role will replace the current one');
  public readonly selectedRole = model<string>('');

  // bonus-detail variant inputs
  public readonly bonusFullName = input<string>('');
  public readonly bonusInitials = input<string>('');
  public readonly bonusSeniorityLabel = input<string>('');
  public readonly bonusRows = input<BonusDetailRow[]>([]);
  public readonly bonusTotalScore = input<string>('');
  public readonly bonusLoading = input<boolean>(false);
  public readonly bonusPiPeriodLabel = input<string | null>(null);

  public readonly confirmed = output<string>();
  public readonly cancelled = output<void>();

  protected readonly value = signal('');
  protected readonly touched = signal(false);
  protected readonly roleMenuOpen = signal(false);
  protected readonly isRoleAssignment = computed(() => this.variant() === 'role-assignment');
  protected readonly isAddUser = computed(() => this.variant() === 'add-user');
  protected readonly isBonusDetail = computed(() => this.variant() === 'bonus-detail');
  protected readonly resolvedConfirmLabel = computed(() =>
    this.isRoleAssignment() ? this.roleConfirmLabel() : this.confirmLabel(),
  );
  protected readonly selectRoleOptions = computed(() =>
    this.roleOptions().filter((option) => option.value !== ''),
  );
  protected readonly selectedRoleLabel = computed(
    () =>
      this.selectRoleOptions().find((option) => option.value === this.selectedRole())?.label ??
      this.newRolePlaceholder(),
  );
  protected readonly confirmIconName = computed<IconName>(() => {
    const icon = this.confirmIcon();
    if (icon === '') return 'arrow-right';
    return icon;
  });

  private readonly elementRef = inject(ElementRef<HTMLElement>);

  private static readonly COMPANY_EMAIL_REGEX = /^[^\s@]+@amalitech\.com$/i;

  protected readonly emailError = computed((): string | null => {
    if (!this.isAddUser()) return null;
    const email = this.value().trim();
    if (!email) return 'Email is required.';
    if (!AddModalComponent.COMPANY_EMAIL_REGEX.test(email))
      return "This email isn't on the company domain";
    const validate = this.validator();
    if (validate) return validate(email);
    return null;
  });

  protected readonly roleError = computed((): string | null => {
    if (!this.isAddUser()) return null;
    return this.selectedRole().trim() ? null : 'Role is required.';
  });

  protected readonly error = computed(() => {
    if (this.isRoleAssignment()) {
      return this.selectedRole().trim() ? null : 'Select a role to continue.';
    }
    if (this.isAddUser()) {
      return this.emailError() ?? this.roleError();
    }
    if (this.custom()) return null;
    const validate = this.validator();
    if (validate) return validate(this.value());
    const label = this.label().trim() || 'Value';
    return this.value().trim() ? null : `${label} is required.`;
  });

  protected readonly canConfirm = computed(() => {
    if (this.isRoleAssignment()) return this.selectedRole().trim().length > 0;
    if (this.isAddUser())
      return this.emailError() === null && this.selectedRole().trim().length > 0;
    if (this.custom()) return this.isValid();
    return this.error() === null;
  });

  protected onConfirm(): void {
    this.touched.set(true);
    if (!this.canConfirm()) return;
    this.confirmed.emit(this.isRoleAssignment() ? this.selectedRole().trim() : this.value().trim());
    this.value.set('');
    this.selectedRole.set('');
    this.roleMenuOpen.set(false);
    this.touched.set(false);
  }

  protected onCancel(): void {
    this.value.set('');
    this.selectedRole.set('');
    this.roleMenuOpen.set(false);
    this.touched.set(false);
    this.cancelled.emit();
  }

  protected toggleRoleMenu(): void {
    this.roleMenuOpen.update((open) => !open);
  }

  protected selectRole(optionValue: string): void {
    this.selectedRole.set(optionValue);
    this.roleMenuOpen.set(false);
    this.touched.set(true);
  }

  protected onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node;
    const host = this.elementRef.nativeElement as HTMLElement;
    if (!host.contains(target)) {
      this.roleMenuOpen.set(false);
      return;
    }
    const dialog = host.querySelector('dialog');
    if (dialog?.contains(target)) return;
    this.onCancel();
  }

  protected trapFocus(event: Event): void {
    const ke = event as KeyboardEvent;
    const hostEl = this.elementRef.nativeElement as HTMLElement;
    const focusable = Array.from(
      hostEl.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((el) => el.offsetParent !== null);

    if (focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable.at(-1)!;

    if (ke.shiftKey) {
      if (document.activeElement === first) {
        ke.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last) {
      ke.preventDefault();
      first.focus();
    }
  }
}
