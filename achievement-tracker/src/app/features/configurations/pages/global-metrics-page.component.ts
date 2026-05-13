import { ChangeDetectionStrategy, Component, HostListener, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ChevronDown, ChevronRight, EllipsisVertical, LucideAngularModule, Plus, Search } from 'lucide-angular';

type GlobalMetric = { readonly id: string; readonly name: string; readonly status: 'Active' | 'Deactivated' };

const GLOBAL_METRICS: readonly GlobalMetric[] = [
  { id: 'pi-objectives', name: 'PI Objective', status: 'Active' },
  { id: 'operational-stability', name: 'Operational Stability', status: 'Active' },
  { id: 'stakeholder-satisfaction', name: 'Stakeholder Satisfaction', status: 'Active' },
  { id: 'sonarqube-reports', name: 'SonarQube Reports', status: 'Active' },
  { id: 'security-rating', name: 'Security Rating', status: 'Deactivated' },
  { id: 'ai-usage', name: 'AI Usage', status: 'Active' },
];

@Component({
  selector: 'auts-global-metrics-page',
  imports: [LucideAngularModule, RouterLink],
  templateUrl: './global-metrics-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GlobalMetricsPageComponent {
  protected readonly Plus = Plus;
  protected readonly Search = Search;
  protected readonly ChevronDown = ChevronDown;
  protected readonly ChevronRight = ChevronRight;
  protected readonly EllipsisVertical = EllipsisVertical;

  protected readonly metrics = GLOBAL_METRICS;

  protected readonly statusOptions = [
    { value: 'active', label: 'Active' },
    { value: 'deactivated', label: 'Deactivated' },
  ] as const;

  protected readonly openMenuId = signal<string | null>(null);
  protected readonly statusDropdownOpen = signal(false);
  protected readonly selectedStatus = signal('');

  protected readonly selectedStatusLabel = computed(
    () => this.statusOptions.find(o => o.value === this.selectedStatus())?.label ?? 'Filter by Status',
  );

  protected toggleMenu(metricId: string): void {
    this.openMenuId.set(this.openMenuId() === metricId ? null : metricId);
  }

  protected closeMenu(): void {
    this.openMenuId.set(null);
  }

  protected toggleStatusDropdown(): void {
    this.statusDropdownOpen.update(open => !open);
  }

  protected selectStatus(value: string): void {
    this.selectedStatus.set(value);
    this.statusDropdownOpen.set(false);
  }

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement;
    if (!target.closest('[data-dropdown]')) {
      this.openMenuId.set(null);
      this.statusDropdownOpen.set(false);
    }
  }
}
