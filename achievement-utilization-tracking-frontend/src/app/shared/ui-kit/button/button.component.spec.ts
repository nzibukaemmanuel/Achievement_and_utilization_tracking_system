import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ButtonComponent } from './button.component';

describe('ButtonComponent', () => {
  const create = () => {
    const fixture = TestBed.createComponent(ButtonComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ButtonComponent],
      providers: [provideRouter([])],
    });
  });

  afterEach(() => vi.clearAllMocks());

  it('renders without errors', () => {
    expect(() => create()).not.toThrow();
  });

  it('classes returns the correct variant class string', () => {
    const fixture = create();
    expect(fixture.componentInstance.classes).toContain('bg-brandDarkBlue');
  });

  it('classes appends w-full when fullWidth is true', () => {
    const fixture = create();
    fixture.componentRef.setInput('fullWidth', true);
    expect(fixture.componentInstance.classes).toContain('w-full');
  });

  it('classes swaps px-4 for px-3 when compact is true', () => {
    const fixture = create();
    fixture.componentRef.setInput('variant', 'secondary');
    fixture.componentRef.setInput('compact', true);
    expect(fixture.componentInstance.classes).toContain('px-3');
    expect(fixture.componentInstance.classes).not.toContain('px-4');
  });

  it('classes keeps border-invert alongside disabled:border-disabled-button when outline is disabled', () => {
    const fixture = create();
    fixture.componentRef.setInput('variant', 'outline');
    fixture.componentRef.setInput('disabled', true);
    expect(fixture.componentInstance.classes).toContain('border-invert');
    expect(fixture.componentInstance.classes).toContain('disabled:border-disabled-button');
  });

  it('classes keeps border-invert when not disabled', () => {
    const fixture = create();
    fixture.componentRef.setInput('variant', 'outline');
    expect(fixture.componentInstance.classes).toContain('border-invert');
  });

  it('classes drops bg-brandDarkBlue when primary is disabled, to avoid the .dark override winning', () => {
    const fixture = create();
    fixture.componentRef.setInput('variant', 'primary');
    fixture.componentRef.setInput('disabled', true);
    expect(fixture.componentInstance.classes).not.toContain('bg-brandDarkBlue ');
    expect(fixture.componentInstance.classes).toContain('disabled:bg-brandBase-300');
  });

  it('classes keeps bg-danger for danger when disabled, since it has no disabled bg override', () => {
    const fixture = create();
    fixture.componentRef.setInput('variant', 'danger');
    fixture.componentRef.setInput('disabled', true);
    expect(fixture.componentInstance.classes).toContain('bg-danger');
  });

  it('classes drops hover:bg-brandDarkBlue-800 when primary is disabled', () => {
    const fixture = create();
    fixture.componentRef.setInput('variant', 'primary');
    fixture.componentRef.setInput('disabled', true);
    expect(fixture.componentInstance.classes).not.toContain('hover:bg-brandDarkBlue-800');
    expect(fixture.componentInstance.classes).toContain('disabled:hover:bg-brandBase-300');
  });

  it('classes drops hover:bg-brandDarkBlue-800 when filled is disabled too', () => {
    const fixture = create();
    fixture.componentRef.setInput('variant', 'filled');
    fixture.componentRef.setInput('disabled', true);
    expect(fixture.componentInstance.classes).not.toContain('hover:bg-brandDarkBlue-800');
    expect(fixture.componentInstance.classes).toContain('disabled:hover:bg-brandBase-300');
  });

  it('classes keeps hover:bg-brandError-800 for danger when disabled', () => {
    const fixture = create();
    fixture.componentRef.setInput('variant', 'danger');
    fixture.componentRef.setInput('disabled', true);
    expect(fixture.componentInstance.classes).toContain('hover:bg-brandError-800');
  });

  it('classes drops text-brandBase-50 when primary is disabled, to avoid the .dark override winning', () => {
    const fixture = create();
    fixture.componentRef.setInput('variant', 'primary');
    fixture.componentRef.setInput('disabled', true);
    expect(fixture.componentInstance.classes).not.toContain('text-brandBase-50');
    expect(fixture.componentInstance.classes).toContain('disabled:text-disabled-primary-text');
  });

  it('classes drops text-brandBase-50 when filled is disabled too', () => {
    const fixture = create();
    fixture.componentRef.setInput('variant', 'filled');
    fixture.componentRef.setInput('disabled', true);
    expect(fixture.componentInstance.classes).not.toContain('text-brandBase-50');
    expect(fixture.componentInstance.classes).toContain('disabled:text-disabled-primary-text');
  });

  it('classes keeps text-brandBase-50 for danger when disabled, since it has no disabled text override', () => {
    const fixture = create();
    fixture.componentRef.setInput('variant', 'danger');
    fixture.componentRef.setInput('disabled', true);
    expect(fixture.componentInstance.classes).toContain('text-brandBase-50');
  });

  it('disables the native button and sets aria-busy while loading', () => {
    const fixture = create();
    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();
    const btn = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(btn.getAttribute('aria-busy')).toBe('true');
  });

  it('shows a spinner and hides the icon while loading', () => {
    const fixture = create();
    fixture.componentRef.setInput('icon', 'refresh-cw');
    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.animate-spin')).not.toBeNull();
    expect(el.querySelector('auts-icon')).toBeNull();
  });

  it('shows the icon and no spinner when not loading', () => {
    const fixture = create();
    fixture.componentRef.setInput('icon', 'refresh-cw');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.animate-spin')).toBeNull();
    expect(el.querySelector('auts-icon')).not.toBeNull();
    expect(el.querySelector('button')!.getAttribute('aria-busy')).toBeNull();
  });

  it('iconName returns the icon input as IconName', () => {
    const fixture = create();
    fixture.componentRef.setInput('icon', 'plus');
    expect(fixture.componentInstance.iconName).toBe('plus');
  });

  it('onClick() emits the clicked output', () => {
    const fixture = create();
    let callCount = 0;
    fixture.componentInstance.clicked.subscribe(() => callCount++);
    fixture.componentInstance.onClick();
    expect(callCount).toBe(1);
  });

  it('forwards ariaLabel to the native button so icon-only buttons have an accessible name', () => {
    const fixture = create();
    fixture.componentRef.setInput('ariaLabel', 'Delete row');
    fixture.detectChanges();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(button.getAttribute('aria-label')).toBe('Delete row');
  });

  it('does not render an aria-label attribute when ariaLabel is unset', () => {
    const fixture = create();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(button.hasAttribute('aria-label')).toBe(false);
  });
});
