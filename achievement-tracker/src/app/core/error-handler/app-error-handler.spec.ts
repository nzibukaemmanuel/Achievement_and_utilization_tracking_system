import { TestBed } from '@angular/core/testing';
import { ToastService } from '@core/services/toast/toast.service';
import { AppErrorHandler } from './app-error-handler';

describe('AppErrorHandler', () => {
  let handler: AppErrorHandler;
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [AppErrorHandler, { provide: ToastService, useValue: mockToast }],
    });

    handler = TestBed.inject(AppErrorHandler);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('calls toastService.error with a user-friendly message', () => {
    handler.handleError();
    expect(mockToast.error).toHaveBeenCalledOnce();
    expect(mockToast.error).toHaveBeenCalledWith('Something went wrong. Please try again.');
  });

  it('does not call toastService.success', () => {
    handler.handleError();
    expect(mockToast.success).not.toHaveBeenCalled();
  });

  it('shows the same generic message on multiple calls', () => {
    handler.handleError();
    handler.handleError();
    handler.handleError();

    expect(mockToast.error).toHaveBeenCalledTimes(3);
    for (const call of mockToast.error.mock.calls as [string][]) {
      expect(call[0]).toBe('Something went wrong. Please try again.');
    }
  });
});
