import { TestBed } from '@angular/core/testing';
import { ToastService } from './toast.service';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ToastService);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('success() adds a toast with success variant', () => {
    service.success('Well done');
    expect(service.toasts()).toHaveLength(1);
    expect(service.toasts()[0]?.message).toBe('Well done');
    expect(service.toasts()[0]?.variant).toBe('success');
  });

  it('error() adds a toast with error variant', () => {
    service.error('Oops');
    expect(service.toasts()).toHaveLength(1);
    expect(service.toasts()[0]?.variant).toBe('error');
  });

  it('dismiss() removes a toast by id', () => {
    service.success('Bye');
    const id = service.toasts()[0]!.id;
    service.dismiss(id);
    expect(service.toasts()).toHaveLength(0);
  });

  it('auto-dismisses toast after 4 seconds (setTimeout callback)', () => {
    vi.useFakeTimers();
    service.success('Fading');
    expect(service.toasts()).toHaveLength(1);
    vi.advanceTimersByTime(4000);
    expect(service.toasts()).toHaveLength(0);
  });
});
