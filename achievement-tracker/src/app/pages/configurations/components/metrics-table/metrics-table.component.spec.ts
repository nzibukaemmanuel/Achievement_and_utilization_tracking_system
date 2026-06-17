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
});
