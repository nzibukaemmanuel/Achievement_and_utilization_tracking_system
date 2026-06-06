import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { Resource } from '@core/types/resource.types';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';

@Component({
  selector: 'auts-resource-table',
  imports: [ButtonComponent, IconComponent],
  templateUrl: './resource-table.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResourceTableComponent {
  public readonly resources = input.required<readonly Resource[]>();
  public readonly openMenuId = input<string | null>(null);

  public readonly menuToggle = output<string>();
  public readonly menuClose = output<void>();
  public readonly viewRequest = output<Resource>();
  public readonly activateRequest = output<string>();
  public readonly deactivateRequest = output<string>();
  public readonly deleteRequest = output<string>();

  protected readonly menuPosition = signal<{ top: number; left: number }>({ top: 0, left: 0 });

  constructor() {
    const destroyRef = inject(DestroyRef);
    const onScroll = (): void => {
      if (this.openMenuId() !== null) this.menuClose.emit();
    };
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    destroyRef.onDestroy(() => document.removeEventListener('scroll', onScroll, true));
  }

  protected getStatusClasses(status: Resource['status']): string {
    const statusClassMap: Record<Resource['status'], string> = {
      Active: 'border-green-200 bg-green-50 text-green-800',
      'On Leave': 'border-brandWarning-200 bg-brandWarning-50 text-brandWarning-800',
      Inactive: 'border-brandDarkBlue-100 bg-brandGray-50 text-brandDarkBlue-800',
    };
    return statusClassMap[status];
  }

  protected getUtilizationBarClasses(utilizationRate: number): string {
    if (utilizationRate >= 80) return 'bg-brandSuccess';
    if (utilizationRate >= 60) return 'bg-brandWarning';
    return 'bg-brandError';
  }

  protected onMenuToggle(resourceId: string, event: MouseEvent): void {
    const btn = event.currentTarget as HTMLElement;
    const rect = btn.getBoundingClientRect();
    this.menuPosition.set({ top: rect.bottom + 4, left: rect.left });
    this.menuToggle.emit(resourceId);
  }
}
