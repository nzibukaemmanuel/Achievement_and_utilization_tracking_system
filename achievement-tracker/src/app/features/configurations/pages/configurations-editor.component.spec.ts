import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import {
  AvailableMetric,
  ConfigurationsEditorComponent,
  PerformanceMetric,
} from './configurations-editor.component';

describe('ConfigurationsEditorComponent', () => {
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ConfigurationsEditorComponent],
      providers: [provideRouter([])],
    });
    router = TestBed.inject(Router);
  });

  const create = () => {
    const fixture = TestBed.createComponent(ConfigurationsEditorComponent);
    fixture.detectChanges();
    return fixture;
  };

  // ─── Rendering ───────────────────────────────────────────────────────────

  it('renders the page heading "Configuration"', () => {
    const fixture = create();
    const h1 = fixture.nativeElement.querySelector('h1') as HTMLHeadingElement;
    expect(h1.textContent?.trim()).toBe('Configuration');
  });

  it('renders six seed metrics in the table by default', () => {
    const fixture = create();
    const rows = fixture.nativeElement.querySelectorAll('tbody tr');
    expect(rows.length).toBe(6);
  });

  it('renders a "Save Configuration" button', () => {
    const fixture = create();
    const el = fixture.nativeElement as HTMLElement;
    const btn = Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes('Save configuration'),
    );
    expect(btn).toBeTruthy();
  });

  // ─── Dropdown ────────────────────────────────────────────────────────────

  it('dropdown is hidden by default', () => {
    const { componentInstance: c } = create();
    expect(c['isDropdownOpen']()).toBe(false);
  });

  it('toggleDropdown() opens the dropdown', () => {
    const fixture = create();
    fixture.componentInstance['toggleDropdown']();
    fixture.detectChanges();
    expect(fixture.componentInstance['isDropdownOpen']()).toBe(true);
  });

  it('toggleDropdown() pre-selects metrics already in the table when opening', () => {
    const { componentInstance: c } = create();
    c['toggleDropdown']();
    const selected: Set<string> = c['selectedMetricIds']();
    expect(selected.size).toBe(6);
  });

  it('toggleDropdown() closes the dropdown when called again', () => {
    const { componentInstance: c } = create();
    c['toggleDropdown']();
    c['toggleDropdown']();
    expect(c['isDropdownOpen']()).toBe(false);
  });

  // ─── Select all / deselect all ───────────────────────────────────────────

  it('toggleSelectAll() selects all available metrics when none are selected', () => {
    const { componentInstance: c } = create();
    c['selectedMetricIds'].set(new Set());
    c['toggleSelectAll']();
    expect(c['isAllSelected']()).toBe(true);
  });

  it('toggleSelectAll() clears selection when all are already selected', () => {
    const { componentInstance: c } = create();
    c['selectedMetricIds'].set(new Set(c['availableToAdd']().map((m: AvailableMetric) => m.id)));
    c['toggleSelectAll']();
    expect(c['selectedMetricIds']().size).toBe(0);
  });

  // ─── Toggle individual metric ─────────────────────────────────────────────

  it('toggleMetricSelection() adds an id when not already selected', () => {
    const { componentInstance: c } = create();
    c['selectedMetricIds'].set(new Set());
    c['toggleMetricSelection']('code-quality');
    expect(c['selectedMetricIds']().has('code-quality')).toBe(true);
  });

  it('toggleMetricSelection() removes an id when already selected', () => {
    const { componentInstance: c } = create();
    c['selectedMetricIds'].set(new Set(['code-quality']));
    c['toggleMetricSelection']('code-quality');
    expect(c['selectedMetricIds']().has('code-quality')).toBe(false);
  });

  // ─── clearSelection ───────────────────────────────────────────────────────

  it('clearSelection() empties selectedMetricIds', () => {
    const { componentInstance: c } = create();
    c['selectedMetricIds'].set(new Set(['pi-objectives', 'ai-usage']));
    c['clearSelection']();
    expect(c['selectedMetricIds']().size).toBe(0);
  });

  // ─── applySelection ───────────────────────────────────────────────────────

  it('applySelection() updates metrics to the selected set', () => {
    const { componentInstance: c } = create();
    c['selectedMetricIds'].set(new Set(['pi-objectives', 'code-quality']));
    c['applySelection']();
    const ids = c['metrics']().map((m: PerformanceMetric) => m.id);
    expect(ids).toContain('pi-objectives');
    expect(ids).toContain('code-quality');
    expect(ids.length).toBe(2);
  });

  it('applySelection() preserves existing weight for a metric already in the table', () => {
    const { componentInstance: c } = create();
    c['metrics'].update((ms: readonly PerformanceMetric[]) =>
      ms.map((m) => (m.id === 'pi-objectives' ? { ...m, weight: 0.5 } : m)),
    );
    c['selectedMetricIds'].set(new Set(['pi-objectives']));
    c['applySelection']();
    const metric = c['metrics']().find((m: PerformanceMetric) => m.id === 'pi-objectives');
    expect(metric?.weight).toBe(0.5);
  });

  it('applySelection() closes the dropdown', () => {
    const { componentInstance: c } = create();
    c['isDropdownOpen'].set(true);
    c['selectedMetricIds'].set(new Set(['pi-objectives']));
    c['applySelection']();
    expect(c['isDropdownOpen']()).toBe(false);
  });

  // ─── Delete metric ────────────────────────────────────────────────────────

  it('deleteMetric() removes the metric from the list', () => {
    const { componentInstance: c } = create();
    c['deleteMetric']('pi-objectives');
    const ids = c['metrics']().map((m: PerformanceMetric) => m.id);
    expect(ids).not.toContain('pi-objectives');
    expect(ids.length).toBe(5);
  });

  // ─── Weight change ────────────────────────────────────────────────────────

  it('onWeightChange() updates the metric weight', () => {
    const { componentInstance: c } = create();
    const event = { target: { value: '0.25' } } as unknown as Event;
    c['onWeightChange']('pi-objectives', event);
    const metric = c['metrics']().find((m: PerformanceMetric) => m.id === 'pi-objectives');
    expect(metric?.weight).toBe(0.25);
  });

  it('onWeightChange() defaults to 0 for a non-numeric value', () => {
    const { componentInstance: c } = create();
    const event = { target: { value: 'abc' } } as unknown as Event;
    c['onWeightChange']('pi-objectives', event);
    const metric = c['metrics']().find((m: PerformanceMetric) => m.id === 'pi-objectives');
    expect(metric?.weight).toBe(0);
  });

  it('onWeightChange() defaults to 0 for a negative value', () => {
    const { componentInstance: c } = create();
    const event = { target: { value: '-1' } } as unknown as Event;
    c['onWeightChange']('pi-objectives', event);
    const metric = c['metrics']().find((m: PerformanceMetric) => m.id === 'pi-objectives');
    expect(metric?.weight).toBe(0);
  });

  // ─── totalWeight computed ─────────────────────────────────────────────────

  it('totalWeight() sums all metric weights correctly', () => {
    const { componentInstance: c } = create();
    // 6 metrics × 0.08 = 0.48
    expect(c['totalWeight']()).toBe(0.48);
  });

  // ─── saveConfiguration ────────────────────────────────────────────────────

  it('saveConfiguration() does not navigate when metrics list is empty', () => {
    expect.hasAssertions();
    const { componentInstance: c } = create();
    const navigateSpy = vi.spyOn(router, 'navigate');
    c['metrics'].set([]);
    c['saveConfiguration']();
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('saveConfiguration() sets offendingMetricId when totalWeight > 1', () => {
    expect.hasAssertions();
    const { componentInstance: c } = create();
    c['metrics'].update((ms: readonly PerformanceMetric[]) =>
      ms.map((m) => ({ ...m, weight: 0.2 })),
    );
    c['saveConfiguration']();
    expect(c['offendingMetricId']()).not.toBeNull();
  });

  it('saveConfiguration() does not navigate when totalWeight exceeds 1', () => {
    expect.hasAssertions();
    const { componentInstance: c } = create();
    const navigateSpy = vi.spyOn(router, 'navigate');
    c['metrics'].update((ms: readonly PerformanceMetric[]) =>
      ms.map((m) => ({ ...m, weight: 0.2 })),
    );
    c['saveConfiguration']();
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('saveConfiguration() navigates to /configurations when valid', async () => {
    const { componentInstance: c } = create();
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    c['metrics'].set([{ id: 'pi-objectives', name: 'PI Objectives', weight: 0.08 }]);
    c['saveConfiguration']();
    expect(router.navigate).toHaveBeenCalledWith(['/configurations']);
  });

  it('saveConfiguration() resets hasAttemptedSave and offendingMetricId on success', async () => {
    const { componentInstance: c } = create();
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    c['metrics'].set([{ id: 'pi-objectives', name: 'PI Objectives', weight: 0.08 }]);
    c['hasAttemptedSave'].set(true);
    c['offendingMetricId'].set('pi-objectives');
    c['saveConfiguration']();
    expect(c['hasAttemptedSave']()).toBe(false);
    expect(c['offendingMetricId']()).toBeNull();
  });
});
