import { ErrorHandler, Injectable, inject } from '@angular/core';
import { ToastService } from '@core/services/toast/toast.service';

@Injectable()
export class AppErrorHandler implements ErrorHandler {
  private readonly toast = inject(ToastService);

  public handleError(): void {
    this.toast.error('Something went wrong. Please try again.');
  }
}
