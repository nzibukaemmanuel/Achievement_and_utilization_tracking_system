import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '@core/services/toast/toast.service';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import type { ToastVariant } from '@core/types/toast.types';
import type { IconName } from '@shared/ui-kit/icon/icon.component';

@Component({
  selector: 'auts-toast',
  imports: [IconComponent],
  templateUrl: './toast.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastComponent {
  protected readonly toast = inject(ToastService);

  protected toastBg(v: ToastVariant): string {
    if (v === 'success') return 'bg-brandSuccess-100';
    if (v === 'info') return 'bg-lightBlue-50';
    return 'bg-brandError-100';
  }

  protected badgeBg(v: ToastVariant): string {
    return v === 'success' ? 'bg-brandSuccess-700' : 'bg-brandError-700';
  }

  protected badgeIcon(v: ToastVariant): IconName {
    return v === 'success' ? 'check' : 'x';
  }

  protected textColor(v: ToastVariant): string {
    return v === 'success' ? 'text-brandSuccess-700' : 'text-brandError-700';
  }
}
