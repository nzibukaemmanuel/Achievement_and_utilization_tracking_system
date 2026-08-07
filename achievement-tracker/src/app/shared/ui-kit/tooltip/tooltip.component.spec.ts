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

  describe('viewport clamping', () => {
    const stubViewport = (width: number, height: number) => {
      vi.stubGlobal('innerWidth', width);
      vi.stubGlobal('innerHeight', height);
    };

    // The tooltip box element is only created once shown, and `afterNextRender` may flush
    // before a test can grab-and-mock that specific instance. Mocking the prototype method
    // (dispatching on the host anchor vs. the fixed-position box by its distinguishing class)
    // sidesteps that timing dependency entirely.
    const mockRectsByElement = (anchorRect: DOMRect, boxRect: DOMRect) => {
      vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
        this: Element,
      ) {
        return this.classList.contains('fixed') ? boxRect : anchorRect;
      });
    };

    it('shifts the tooltip left when it would overflow the right edge of the viewport', async () => {
      const fixture = create();
      stubViewport(1024, 768);
      mockRectsByElement(
        { top: 100, bottom: 120, left: 900, right: 920, width: 20, height: 20 } as DOMRect,
        // 300px wide, centered on left=910 -> spans 760..1060, overflowing the 1024 viewport.
        { top: 50, bottom: 90, left: 760, right: 1060, width: 300, height: 40 } as DOMRect,
      );

      fixture.nativeElement.dispatchEvent(new MouseEvent('mouseenter'));
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const box = fixture.nativeElement.querySelector('[role="tooltip"]')
        ?.parentElement as HTMLElement;
      // Shifted left by (1060 - (1024 - 8)) = 44px, so left goes from 910 to 866.
      expect(box.style.left).toBe('866px');
    });

    it('does not adjust the position when the tooltip already fits within the viewport', async () => {
      const fixture = create();
      stubViewport(1024, 768);
      mockRectsByElement(
        { top: 100, bottom: 120, left: 50, right: 70, width: 20, height: 20 } as DOMRect,
        { top: 40, bottom: 80, left: 20, right: 100, width: 80, height: 40 } as DOMRect,
      );

      fixture.nativeElement.dispatchEvent(new MouseEvent('mouseenter'));
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const box = fixture.nativeElement.querySelector('[role="tooltip"]')
        ?.parentElement as HTMLElement;
      expect(box.style.left).toBe('60px'); // unchanged: rect.left (50) + width / 2 (10)
    });
  });
});
