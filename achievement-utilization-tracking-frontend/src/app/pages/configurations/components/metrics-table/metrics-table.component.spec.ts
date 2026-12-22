import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MetricsTableComponent } from './metrics-table.component';

describe('MetricsTableComponent', () => {
  const METRICS = [{ id: 'pi-1', name: 'PI Objective', weight: 0.5 }];

  const create = () => {
    const fixture = TestBed.createComponent(MetricsTableComponent);
    fixture.componentRef.setInput('metrics', METRICS);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MetricsTableComponent],
      providers: [provideRouter([])],
    });
  });

  afterEach(() => vi.clearAllMocks());

  it('renders without errors', () => {
    expect(() => create()).not.toThrow();
  });

  it('renders the empty state component when there are no metrics', () => {
    const fixture = TestBed.createComponent(MetricsTableComponent);
    fixture.componentRef.setInput('metrics', []);
    fixture.detectChanges();

    const emptyState = fixture.nativeElement.querySelector('auts-empty-state');
    expect(emptyState).toBeTruthy();
    expect(fixture.nativeElement.querySelector('auts-table')).toBeFalsy();
  });

  it('renders the table instead of the empty state when metrics are present', () => {
    const fixture = create();

    expect(fixture.nativeElement.querySelector('auts-table')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('auts-empty-state')).toBeFalsy();
  });

  it('onWeightChange() emits weightChange with the id and event', () => {
    const fixture = create();
    const emitted: { id: string; event: Event }[] = [];
    fixture.componentInstance.weightChange.subscribe((v) => emitted.push(v));

    const event = new Event('input');
    fixture.componentInstance.onWeightChange('pi-1', event);

    expect(emitted).toHaveLength(1);
    expect(emitted[0]).toEqual({ id: 'pi-1', event });
  });

  it('weight input has default border and text colour when weightExceedsLimit is false', async () => {
    const fixture = TestBed.createComponent(MetricsTableComponent);
    fixture.componentRef.setInput('metrics', METRICS);
    fixture.componentRef.setInput('weightExceedsLimit', false);
    fixture.detectChanges();
    await fixture.whenStable();
    const input = fixture.nativeElement.querySelector('input[type="number"]') as HTMLInputElement;
    expect(input.classList).toContain('border-brandDarkBlue-100');
    expect(input.classList).toContain('text-brandDarkBlue-400');
    expect(input.classList).not.toContain('border-brandError-700');
    expect(input.classList).not.toContain('text-brandError-700');
  });

  it('weight input turns red when weightExceedsLimit is true', async () => {
    const fixture = TestBed.createComponent(MetricsTableComponent);
    fixture.componentRef.setInput('metrics', METRICS);
    fixture.componentRef.setInput('weightExceedsLimit', true);
    fixture.detectChanges();
    await fixture.whenStable();
    const input = fixture.nativeElement.querySelector('input[type="number"]') as HTMLInputElement;
    expect(input.classList).toContain('border-brandError-700');
    expect(input.classList).toContain('text-brandError-700');
    expect(input.classList).not.toContain('border-brandDarkBlue-100');
    expect(input.classList).not.toContain('text-brandDarkBlue-400');
  });

  describe('pressing Enter in a weight input', () => {
    const MULTI_METRICS = [
      { id: 'm-1', name: 'Stakeholders Satisfaction', weight: 0.5 },
      { id: 'm-2', name: 'PI Objectives', weight: 0.5 },
      { id: 'm-3', name: 'Other Metric', weight: 0 },
    ];

    const createMulti = () => {
      const fixture = TestBed.createComponent(MetricsTableComponent);
      fixture.componentRef.setInput('metrics', MULTI_METRICS);
      fixture.detectChanges();
      return fixture;
    };

    it('moves focus to the next weight input instead of submitting anything', () => {
      const fixture = createMulti();
      const first = fixture.nativeElement.querySelector('#weight-m-1') as HTMLInputElement;
      const second = fixture.nativeElement.querySelector('#weight-m-2') as HTMLInputElement;
      first.focus();

      first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

      expect(document.activeElement).toBe(second);
    });

    it('leaves focus in place when on the last weight input', () => {
      const fixture = createMulti();
      const last = fixture.nativeElement.querySelector('#weight-m-3') as HTMLInputElement;
      last.focus();

      expect(() =>
        last.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })),
      ).not.toThrow();
      expect(document.activeElement).toBe(last);
    });
  });
});
