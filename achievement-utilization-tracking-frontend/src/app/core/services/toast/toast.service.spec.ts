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

  // ── success ───────────────────────────────────────────────────────────────

  it('success() adds a toast with success variant', () => {
    service.success('Well done');
    expect(service.toasts()).toHaveLength(1);
    expect(service.toasts()[0]?.message).toBe('Well done');
    expect(service.toasts()[0]?.variant).toBe('success');
  });

  it('success() assigns an id to the toast', () => {
    service.success('Hello');
    expect(service.toasts()[0]?.id).toBeTruthy();
  });

  // ── error ─────────────────────────────────────────────────────────────────

  it('error() adds a toast with error variant', () => {
    service.error('Oops');
    expect(service.toasts()).toHaveLength(1);
    expect(service.toasts()[0]?.variant).toBe('error');
  });

  it('error() sets the message correctly', () => {
    service.error('Something went wrong');
    expect(service.toasts()[0]?.message).toBe('Something went wrong');
  });

  // ── multiple toasts ───────────────────────────────────────────────────────

  it('adding multiple toasts stacks them all', () => {
    service.success('First');
    service.error('Second');
    service.success('Third');
    expect(service.toasts()).toHaveLength(3);
  });

  it('each toast has a unique id', () => {
    service.success('A');
    service.success('B');
    service.success('C');
    const ids = service.toasts().map((t) => t.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(3);
  });

  it('toasts preserve order of insertion', () => {
    service.success('First');
    service.error('Second');
    expect(service.toasts()[0]?.message).toBe('First');
    expect(service.toasts()[1]?.message).toBe('Second');
  });

  // ── dismiss ───────────────────────────────────────────────────────────────

  it('dismiss() removes a toast by id', () => {
    service.success('Bye');
    const id = service.toasts()[0]!.id;
    service.dismiss(id);
    expect(service.toasts()).toHaveLength(0);
  });

  it('dismiss() with an unknown id is a no-op', () => {
    service.success('Keep me');
    service.dismiss('non-existent-id');
    expect(service.toasts()).toHaveLength(1);
  });

  it('dismiss() removes only the targeted toast when multiple exist', () => {
    service.success('Keep');
    service.error('Remove me');
    const removeId = service.toasts()[1]!.id;
    service.dismiss(removeId);
    expect(service.toasts()).toHaveLength(1);
    expect(service.toasts()[0]?.message).toBe('Keep');
  });

  it('dismiss() on an already dismissed id is a no-op', () => {
    service.success('Once');
    const id = service.toasts()[0]!.id;
    service.dismiss(id);
    service.dismiss(id);
    expect(service.toasts()).toHaveLength(0);
  });

  // ── auto-dismiss ──────────────────────────────────────────────────────────

  it('auto-dismisses toast after 4 seconds', () => {
    vi.useFakeTimers();
    service.success('Fading');
    expect(service.toasts()).toHaveLength(1);
    vi.advanceTimersByTime(4000);
    expect(service.toasts()).toHaveLength(0);
  });

  it('toast still exists just before 4 seconds', () => {
    vi.useFakeTimers();
    service.success('Still here');
    vi.advanceTimersByTime(3999);
    expect(service.toasts()).toHaveLength(1);
  });

  it('error toast stays for 8 seconds', () => {
    vi.useFakeTimers();
    service.error('Persistent');
    vi.advanceTimersByTime(7999);
    expect(service.toasts()).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(service.toasts()).toHaveLength(0);
  });

  it('each toast auto-dismisses independently', () => {
    vi.useFakeTimers();
    service.success('First');
    vi.advanceTimersByTime(2000);
    service.success('Second');
    vi.advanceTimersByTime(2000);
    // First should be gone (4s elapsed), Second still present (2s elapsed)
    expect(service.toasts()).toHaveLength(1);
    expect(service.toasts()[0]?.message).toBe('Second');
  });

  it('manually dismissed toast does not error when auto-dismiss fires', () => {
    vi.useFakeTimers();
    service.success('Manual dismiss');
    const id = service.toasts()[0]!.id;
    service.dismiss(id);
    expect(() => vi.advanceTimersByTime(4000)).not.toThrow();
    expect(service.toasts()).toHaveLength(0);
  });
});
