import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { ConfigurationsEditorComponent } from './configurations-editor.component';
import { ToastService } from '@core/services/toast.service';

describe('ConfigurationsEditorComponent', () => {
  let toastService: ToastService;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ConfigurationsEditorComponent],
      providers: [provideRouter([])],
    });
    toastService = TestBed.inject(ToastService);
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
    const btn = Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find(
      (b) => b.textContent?.includes('Save configuration'),
    );
    expect(btn).toBeTruthy();
  });

  // ─── Dropdown ────────────────────────────────────────────────────────────

  it('dropdown is hidden by default', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    expect(component.isDropdownOpen()).toBe(false);
  });

  it('toggleDropdown() opens the dropdown', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    component.toggleDropdown();
    fixture.detectChanges();
    expect(component.isDropdownOpen()).toBe(true);
  });

  it('toggleDropdown() pre-selects metrics already in the table when opening', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    component.toggleDropdown();
    const selected: Set<string> = component.selectedMetricIds();
    expect(selected.size).toBe(6);
  });

  it('toggleDropdown() closes the dropdown when called again', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    component.toggleDropdown();
    component.toggleDropdown();
    expect(component.isDropdownOpen()).toBe(false);
  });

  // ─── Select all / deselect all ───────────────────────────────────────────

  it('toggleSelectAll() selects all available metrics when none are selected', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    component.selectedMetricIds.set(new Set());
    component.toggleSelectAll();
    expect(component.isAllSelected()).toBe(true);
  });

  it('toggleSelectAll() clears selection when all are already selected', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    component.selectedMetricIds.set(
      new Set(component.availableToAdd().map((m: any) => m.id)),
    );
    component.toggleSelectAll();
    expect(component.selectedMetricIds().size).toBe(0);
  });

  // ─── Toggle individual metric ─────────────────────────────────────────────

  it('toggleMetricSelection() adds an id when not already selected', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    component.selectedMetricIds.set(new Set());
    component.toggleMetricSelection('code-quality');
    expect(component.selectedMetricIds().has('code-quality')).toBe(true);
  });

  it('toggleMetricSelection() removes an id when already selected', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    component.selectedMetricIds.set(new Set(['code-quality']));
    component.toggleMetricSelection('code-quality');
    expect(component.selectedMetricIds().has('code-quality')).toBe(false);
  });

  // ─── clearSelection ───────────────────────────────────────────────────────

  it('clearSelection() empties selectedMetricIds', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    component.selectedMetricIds.set(new Set(['pi-objectives', 'ai-usage']));
    component.clearSelection();
    expect(component.selectedMetricIds().size).toBe(0);
  });

  // ─── applySelection ───────────────────────────────────────────────────────

  it('applySelection() updates metrics to the selected set', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    component.selectedMetricIds.set(new Set(['pi-objectives', 'code-quality']));
    component.applySelection();
    const ids = component.metrics().map((m: any) => m.id);
    expect(ids).toContain('pi-objectives');
    expect(ids).toContain('code-quality');
    expect(ids.length).toBe(2);
  });

  it('applySelection() preserves existing weight for a metric already in the table', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    // Change weight of pi-objectives
    component.metrics.update((ms: any[]) =>
      ms.map((m) => (m.id === 'pi-objectives' ? { ...m, weight: 0.5 } : m)),
    );
    component.selectedMetricIds.set(new Set(['pi-objectives']));
    component.applySelection();
    const metric = component.metrics().find((m: any) => m.id === 'pi-objectives');
    expect(metric.weight).toBe(0.5);
  });

  it('applySelection() closes the dropdown', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    component.isDropdownOpen.set(true);
    component.selectedMetricIds.set(new Set(['pi-objectives']));
    component.applySelection();
    expect(component.isDropdownOpen()).toBe(false);
  });

  // ─── Delete metric ────────────────────────────────────────────────────────

  it('requestDeleteMetric() sets pendingDeleteId', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    component.requestDeleteMetric('pi-objectives');
    expect(component.pendingDeleteId()).toBe('pi-objectives');
  });

  it('confirmDeleteMetric() removes the metric and shows a success toast', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    const successSpy = vi.spyOn(toastService, 'success');

    component.requestDeleteMetric('pi-objectives');
    component.confirmDeleteMetric();

    const ids = component.metrics().map((m: any) => m.id);
    expect(ids).not.toContain('pi-objectives');
    expect(successSpy).toHaveBeenCalledWith('Configuration deleted successfully');
    expect(component.pendingDeleteId()).toBeNull();
  });

  it('confirmDeleteMetric() does nothing if pendingDeleteId is null', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    const successSpy = vi.spyOn(toastService, 'success');
    component.pendingDeleteId.set(null);
    component.confirmDeleteMetric();
    expect(component.metrics().length).toBe(6);
    expect(successSpy).not.toHaveBeenCalled();
  });

  it('cancelDeleteMetric() clears pendingDeleteId without deleting', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    component.requestDeleteMetric('pi-objectives');
    component.cancelDeleteMetric();
    expect(component.pendingDeleteId()).toBeNull();
    expect(component.metrics().length).toBe(6);
  });

  // ─── Weight change ────────────────────────────────────────────────────────

  it('onWeightChange() updates the metric weight', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    const event = { target: { value: '0.25' } } as unknown as Event;
    component.onWeightChange('pi-objectives', event);
    const metric = component.metrics().find((m: any) => m.id === 'pi-objectives');
    expect(metric.weight).toBe(0.25);
  });

  it('onWeightChange() defaults to 0 for a non-numeric value', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    const event = { target: { value: 'abc' } } as unknown as Event;
    component.onWeightChange('pi-objectives', event);
    const metric = component.metrics().find((m: any) => m.id === 'pi-objectives');
    expect(metric.weight).toBe(0);
  });

  it('onWeightChange() defaults to 0 for a negative value', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    const event = { target: { value: '-1' } } as unknown as Event;
    component.onWeightChange('pi-objectives', event);
    const metric = component.metrics().find((m: any) => m.id === 'pi-objectives');
    expect(metric.weight).toBe(0);
  });

  // ─── totalWeight computed ─────────────────────────────────────────────────

  it('totalWeight() sums all metric weights correctly', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    // 6 metrics × 0.08 = 0.48
    expect(component.totalWeight()).toBe(0.48);
  });

  // ─── saveConfiguration ────────────────────────────────────────────────────

  it('saveConfiguration() shows error toast and does not navigate when metrics list is empty', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    const errorSpy = vi.spyOn(toastService, 'error');
    const navigateSpy = vi.spyOn(router, 'navigate');
    component.metrics.set([]);
    component.saveConfiguration();
    expect(errorSpy).toHaveBeenCalledWith('Configuration failed');
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('saveConfiguration() shows error toast when totalWeight exceeds 1', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    const errorSpy = vi.spyOn(toastService, 'error');
    component.metrics.update((ms: any[]) => ms.map((m) => ({ ...m, weight: 0.2 })));
    component.saveConfiguration();
    expect(errorSpy).toHaveBeenCalledWith('Configuration failed');
  });

  it('saveConfiguration() sets offendingMetricId when totalWeight > 1', () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    component.metrics.update((ms: any[]) => ms.map((m) => ({ ...m, weight: 0.2 })));
    component.saveConfiguration();
    expect(component.offendingMetricId()).not.toBeNull();
  });

  it('saveConfiguration() shows success toast and navigates when valid', async () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    const successSpy = vi.spyOn(toastService, 'success');
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    component.metrics.set([{ id: 'pi-objectives', name: 'PI Objectives', weight: 0.08 }]);
    component.saveConfiguration();
    expect(successSpy).toHaveBeenCalledWith('Configuration saved successfully');
    expect(router.navigate).toHaveBeenCalledWith(['/configurations']);
  });

  it('saveConfiguration() resets hasAttemptedSave and offendingMetricId on success', async () => {
    const fixture = create();
    const component = fixture.componentInstance as any;
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    component.metrics.set([{ id: 'pi-objectives', name: 'PI Objectives', weight: 0.08 }]);
    component.hasAttemptedSave.set(true);
    component.offendingMetricId.set('pi-objectives');
    component.saveConfiguration();
    expect(component.hasAttemptedSave()).toBe(false);
    expect(component.offendingMetricId()).toBeNull();
  });
});
