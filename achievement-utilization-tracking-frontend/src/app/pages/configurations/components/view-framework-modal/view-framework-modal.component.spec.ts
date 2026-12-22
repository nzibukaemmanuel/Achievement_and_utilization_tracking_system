import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import { ViewFrameworkModalComponent } from './view-framework-modal.component';

const DETAIL = {
  id: 'fw-1',
  name: 'Standard',
  status: 'Active' as const,
  metrics: [{ name: 'Quality', weight: 0.6 }],
  piCodes: ['PI-1', 'PI-2'],
};

describe('ViewFrameworkModalComponent', () => {
  let mockService: { getById: ReturnType<typeof vi.fn>; update?: ReturnType<typeof vi.fn> };

  const create = async (id = 'fw-1') => {
    const fixture = TestBed.createComponent(ViewFrameworkModalComponent);
    fixture.componentRef.setInput('frameworkId', id);
    fixture.detectChanges();
    await vi.waitFor(() => expect(mockService.getById).toHaveBeenCalled());
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    mockService = { getById: vi.fn().mockResolvedValue(DETAIL) };
    TestBed.configureTestingModule({
      imports: [ViewFrameworkModalComponent],
      providers: [provideRouter([]), { provide: ScoringFrameworksService, useValue: mockService }],
    });
  });

  it('fetches framework by id on init', async () => {
    await create('fw-1');
    expect(mockService.getById).toHaveBeenCalledWith('fw-1');
  });

  it('displays PI codes as usage', async () => {
    const fixture = await create();
    expect(fixture.componentInstance['store'].usage()).toBe('PI-1, PI-2');
  });

  it('lists the PIs in use and lets the user choose how many to see per page', async () => {
    const codes = Array.from({ length: 30 }, (_, i) => `PI-${i + 1}`);
    mockService.getById.mockResolvedValue({ ...DETAIL, piCodes: codes });
    const fixture = await create();
    const items = () => fixture.nativeElement.querySelectorAll('ul[aria-label] li').length;

    expect(items()).toBe(10);
    expect(fixture.nativeElement.querySelector('auts-pagination')).not.toBeNull();

    fixture.componentInstance['usedBy'].setPageSize(25);
    fixture.detectChanges();
    expect(items()).toBe(25);

    fixture.componentInstance['usedBy'].next();
    fixture.detectChanges();
    expect(items()).toBe(5);
  });

  it('shows "None" when no PI codes', async () => {
    mockService.getById.mockResolvedValue({ ...DETAIL, piCodes: [] });
    const fixture = await create();
    expect(fixture.componentInstance['store'].usage()).toBe('None');
  });

  describe('layouts', () => {
    const open = async (layout?: 'full' | 'details', detail = DETAIL, admin = true) => {
      mockService.getById.mockResolvedValue(detail);
      const fixture = TestBed.createComponent(ViewFrameworkModalComponent);
      fixture.componentRef.setInput('frameworkId', 'fw-1');
      fixture.componentRef.setInput('canModifyFramework', admin);
      if (layout) fixture.componentRef.setInput('layout', layout);
      fixture.detectChanges();
      await vi.waitFor(() => expect(mockService.getById).toHaveBeenCalled());
      await fixture.whenStable();
      fixture.detectChanges();
      return fixture;
    };
    const text = (f: { nativeElement: HTMLElement }) => f.nativeElement.textContent ?? '';
    const buttons = (f: { nativeElement: HTMLElement }) =>
      Array.from(f.nativeElement.querySelectorAll('dialog button')).map((b) =>
        b.textContent?.trim(),
      );

    it('the default layout keeps the usage line and the Edit action', async () => {
      const fixture = await open(undefined, { ...DETAIL, piCodes: [] });
      expect(text(fixture)).toContain('Usage:');
      expect(buttons(fixture)).toEqual(['Close', 'Edit']);
      expect(text(fixture)).not.toContain('Active');
    });

    describe('editing (full layout)', () => {
      const EDITABLE = {
        ...DETAIL,
        piCodes: [],
        metrics: [{ id: 'm-1', configId: 'c-1', name: 'Quality', weight: 1 }],
      };
      const click = (f: { nativeElement: HTMLElement }, label: string) =>
        (
          Array.from(f.nativeElement.querySelectorAll('dialog button')).find(
            (b) => b.textContent?.trim() === label,
          ) as HTMLButtonElement
        ).click();

      it('Edit switches to Cancel and Save, and Cancel goes back', async () => {
        const fixture = await open(undefined, EDITABLE);

        click(fixture, 'Edit');
        fixture.detectChanges();
        expect(buttons(fixture)).toEqual(['Cancel', 'Save']);

        click(fixture, 'Cancel');
        fixture.detectChanges();
        expect(buttons(fixture)).toEqual(['Close', 'Edit']);
      });

      it('Save sends the framework to the service and leaves edit mode', async () => {
        mockService.update = vi.fn().mockResolvedValue(undefined);
        const fixture = await open(undefined, EDITABLE);
        click(fixture, 'Edit');
        fixture.detectChanges();

        click(fixture, 'Save');
        await vi.waitFor(() => expect(mockService.update).toHaveBeenCalled());
        await fixture.whenStable();
        fixture.detectChanges();

        expect(mockService.update).toHaveBeenCalledWith('fw-1', 'Standard', [
          { metricId: 'c-1', weight: 1 },
        ]);
        expect(buttons(fixture)).toEqual(['Close', 'Edit']);
      });
    });

    it('the details layout shows the status badge, hides usage and offers only Close', async () => {
      const fixture = await open('details');
      expect(text(fixture)).toContain('Scoring Framework Details');
      expect(text(fixture)).toContain('Active');
      expect(text(fixture)).not.toContain('Usage:');
      expect(text(fixture)).toContain('Quality');
      expect(text(fixture)).toContain('Total weight');
      expect(buttons(fixture)).toEqual(['Close']);
    });

    it('the details layout never offers Edit, even to an editor of an unused framework', async () => {
      const fixture = await open('details', { ...DETAIL, piCodes: [] }, true);
      expect(buttons(fixture)).toEqual(['Close']);
    });

    it('the details layout styles a deactivated framework differently', async () => {
      const fixture = await open('details', { ...DETAIL, status: 'Deactivated' as never });
      const badge = Array.from(
        (fixture.nativeElement as HTMLElement).querySelectorAll('dialog span'),
      ).find((s) => s.textContent?.trim() === 'Deactivated');
      expect(badge).toBeTruthy();
      expect(badge?.classList).not.toContain('text-green-800');
    });

    it('Close emits closed in the default layout too', async () => {
      const fixture = await open(undefined, { ...DETAIL, piCodes: [] }, false);
      let closed = false;
      fixture.componentInstance.closed.subscribe(() => (closed = true));
      (
        Array.from(fixture.nativeElement.querySelectorAll('dialog button')).find(
          (b) => (b as HTMLElement).textContent?.trim() === 'Close',
        ) as HTMLButtonElement
      ).click();
      expect(closed).toBe(true);
    });

    it('Close emits closed', async () => {
      const fixture = await open('details');
      let closed = false;
      fixture.componentInstance.closed.subscribe(() => (closed = true));
      (
        Array.from(fixture.nativeElement.querySelectorAll('dialog button')).find(
          (b) => (b as HTMLElement).textContent?.trim() === 'Close',
        ) as HTMLButtonElement
      ).click();
      expect(closed).toBe(true);
    });
  });

  it('emits closed when dismissed', async () => {
    const fixture = await create();
    let called = false;
    fixture.componentInstance.closed.subscribe(() => (called = true));
    fixture.componentInstance.closed.emit();
    expect(called).toBe(true);
  });
});
