import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Check, LucideAngularModule, X } from 'lucide-angular';
import { ToastService } from '@core/services/toast.service';

@Component({
  selector: 'auts-toast',
  imports: [LucideAngularModule],
  templateUrl: './toast.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastComponent {
  protected readonly toast = inject(ToastService);
  protected readonly Check = Check;
  protected readonly X = X;
}
