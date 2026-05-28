import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ToastComponent } from './toast.component';
import { ToastService } from '@core/services/toast/toast.service';

describe('ToastComponent', () => {
  let fixture: ComponentFixture<ToastComponent>;
  let toastService: ToastService;
  let nativeEl: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ToastComponent] });
    fixture = TestBed.createComponent(ToastComponent);
    toastService = TestBed.inject(ToastService);
    fixture.detectChanges();
    nativeEl = fixture.nativeElement;
  });

  it('renders no alert elements when there are no toasts', () => {
    expect(nativeEl.querySelectorAll('[role="alert"]').length).toBe(0);
  });

  it('renders one alert when a success toast is added', () => {
    toastService.success('Saved!');
    fixture.detectChanges();
    expect(nativeEl.querySelectorAll('[role="alert"]').length).toBe(1);
  });

  it('renders the toast message text', () => {
    toastService.success('Configuration saved');
    fixture.detectChanges();
    const alert = nativeEl.querySelector('[role="alert"]') as HTMLElement;
    expect(alert.textContent).toContain('Configuration saved');
  });

  it('applies success background class for a success toast', () => {
    toastService.success('All good');
    fixture.detectChanges();
    const alert = nativeEl.querySelector('[role="alert"]') as HTMLElement;
    expect(alert.classList.contains('bg-brandSuccess-100')).toBe(true);
  });

  it('applies error background class for an error toast', () => {
    toastService.error('Something failed');
    fixture.detectChanges();
    const alert = nativeEl.querySelector('[role="alert"]') as HTMLElement;
    expect(alert.classList.contains('bg-brandError-100')).toBe(true);
  });

  it('renders multiple toasts when multiple are added', () => {
    toastService.success('First');
    toastService.error('Second');
    fixture.detectChanges();
    expect(nativeEl.querySelectorAll('[role="alert"]').length).toBe(2);
  });

  it('removes an alert after it is dismissed', () => {
    toastService.success('Gone soon');
    fixture.detectChanges();
    const id = toastService.toasts()[0].id;

    toastService.dismiss(id);
    fixture.detectChanges();

    expect(nativeEl.querySelectorAll('[role="alert"]').length).toBe(0);
  });

  it('has an aria-live="polite" region', () => {
    const region = nativeEl.querySelector('[aria-live="polite"]');
    expect(region).toBeTruthy();
  });
});
