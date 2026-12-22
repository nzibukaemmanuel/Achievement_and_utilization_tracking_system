import { Injectable, signal } from '@angular/core';
import { Toast, ToastVariant } from '../../types/toast.types';

const AUTO_DISMISS_MS = 4000;
const ERROR_AUTO_DISMISS_MS = 8000;

@Injectable({ providedIn: 'root' })
export class ToastService {
  public readonly toasts = signal<readonly Toast[]>([]);

  public success(message: string): void {
    this.add(message, 'success');
  }

  public error(message: string): void {
    this.add(message, 'error');
  }

  public info(message: string): void {
    this.add(message, 'info');
  }

  public dismiss(id: string): void {
    this.toasts.update((current) => current.filter((t) => t.id !== id));
  }

  private add(message: string, variant: ToastVariant): void {
    const id = crypto.randomUUID();
    this.toasts.update((current) => [...current, { id, message, variant }]);
    const duration = variant === 'error' ? ERROR_AUTO_DISMISS_MS : AUTO_DISMISS_MS;
    setTimeout(() => this.dismiss(id), duration);
  }
}
