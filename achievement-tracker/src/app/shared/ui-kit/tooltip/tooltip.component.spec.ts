import { TestBed } from '@angular/core/testing';
import { TooltipComponent } from './tooltip.component';

describe('TooltipComponent', () => {
  const create = () => {
    const fixture = TestBed.createComponent(TooltipComponent);
    fixture.componentRef.setInput('text', 'Helpful hint');
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TooltipComponent] });
  });

  afterEach(() => vi.restoreAllMocks());

  it('renders without errors', () => {
    expect(() => create()).not.toThrow();
  });

  it('does not render the tooltip box until shown', () => {
    const fixture = create();
    expect(fixture.nativeElement.querySelector('[role="tooltip"]')).toBeNull();
  });

  it('shows the tooltip content on mouseenter when not externally controlled', () => {
    const fixture = create();
    fixture.nativeElement.dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="tooltip"]')?.textContent).toContain(
      'Helpful hint',
    );
  });

  it('computes a position from the host bounding rect when forced visible via externalVisible', () => {
    const fixture = create();
    vi.spyOn(fixture.nativeElement, 'getBoundingClientRect').mockReturnValue({
      top: 100,
      bottom: 120,
      left: 50,
      right: 70,
      width: 20,
      height: 20,
    } as DOMRect);

    fixture.componentRef.setInput('externalVisible', true);
    fixture.detectChanges();

    const box = fixture.nativeElement.querySelector('[role="tooltip"]')
      ?.parentElement as HTMLElement;
    expect(box.style.top).toBe('84px'); // rect.top (100) - GAP (16)
    expect(box.style.left).toBe('60px'); // rect.left (50) + width / 2 (10)
  });

  it('uses the provided externalPosition instead of computing one', () => {
    const fixture = create();
    vi.spyOn(fixture.nativeElement, 'getBoundingClientRect').mockReturnValue({
      top: 100,
      bottom: 120,
      left: 50,
      right: 70,
      width: 20,
      height: 20,
    } as DOMRect);

    fixture.componentRef.setInput('externalVisible', true);
    fixture.componentRef.setInput('externalPosition', { top: 5, left: 5 });
    fixture.detectChanges();

    const box = fixture.nativeElement.querySelector('[role="tooltip"]')
      ?.parentElement as HTMLElement;
    expect(box.style.top).toBe('5px');
    expect(box.style.left).toBe('5px');
  });

  it('hides the tooltip when externalVisible is false, regardless of hover', () => {
    const fixture = create();
    fixture.componentRef.setInput('externalVisible', false);
    fixture.nativeElement.dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="tooltip"]')).toBeNull();
  });
});
