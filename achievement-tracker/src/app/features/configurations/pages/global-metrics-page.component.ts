import { ChangeDetectionStrategy, Component, HostListener, signal } from '@angular/core';
import { LucideAngularModule, Plus, Search } from 'lucide-angular';
import {
  BreadcrumbComponent,
  BreadcrumbItem,
} from '@shared/components/breadcrumb/breadcrumb.component';
import { GlobalMetricsTableComponent } from '../components/global-metrics-table/global-metrics-table.component';
import { GlobalMetricsFilterComponent } from '../components/global-metrics-filter/global-metrics-filter.component';
import { GlobalMetric } from '../types/global-metric.types';

const INITIAL_METRICS: GlobalMetric[] = [
  { id: 'pi-objectives', name: 'PI Objective', status: 'Active' },
  { id: 'operational-stability', name: 'Operational Stability', status: 'Active' },
  { id: 'stakeholder-satisfaction', name: 'Stakeholder Satisfaction', status: 'Active' },
  { id: 'sonarqube-reports', name: 'SonarQube Reports', status: 'Active' },
  { id: 'security-rating', name: 'Security Rating', status: 'Deactivated' },
  { id: 'ai-usage', name: 'AI Usage', status: 'Active' },
];

@Component({
  selector: 'auts-global-metrics-page',
  imports: [
    LucideAngularModule,
    BreadcrumbComponent,
    GlobalMetricsTableComponent,
    GlobalMetricsFilterComponent,
  ],
  templateUrl: './global-metrics-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GlobalMetricsPageComponent {
  protected readonly Plus = Plus;
  protected readonly Search = Search;

  protected readonly metrics = signal<GlobalMetric[]>([...INITIAL_METRICS]);
  protected readonly newMetricId = signal<string | null>(null);
  protected readonly openMenuId = signal<string | null>(null);

  protected readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Configurations', routerLink: '/configurations' },
    { label: 'Global Metrics' },
  ];

  protected readonly statusOptions = [
    { value: 'active', label: 'Active' },
    { value: 'deactivated', label: 'Deactivated' },
  ] as const;

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    if (!(event.target as HTMLElement).closest('[data-dropdown]')) {
      this.openMenuId.set(null);
    }
  }

  protected createMetric(): void {
    const id = `new-metric-${Date.now()}`;
    this.metrics.update((list) => [...list, { id, name: '', status: 'Active' }]);
    this.newMetricId.set(id);
  }

  protected commitMetric(): void {
    this.newMetricId.set(null);
  }

  protected updateMetricName(id: string, name: string): void {
    this.metrics.update((list) => list.map((m) => (m.id === id ? { ...m, name } : m)));
  }

  protected toggleMenu(metricId: string): void {
    this.openMenuId.set(this.openMenuId() === metricId ? null : metricId);
  }

  protected closeMenu(): void {
    this.openMenuId.set(null);
  }
}
