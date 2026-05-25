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
});
