import { Injectable, Signal, computed, signal } from '@angular/core';
import { Resource, ResourceStats } from '@resources/types/resource.types';
import { INITIAL_RESOURCES } from '@resources/data/resources.data';

@Injectable({ providedIn: 'root' })
export class ResourceService {
  public readonly resources: Signal<Resource[]>;

  public readonly resourceStats: Signal<ResourceStats>;

  private readonly _resources = signal<Resource[]>([...INITIAL_RESOURCES]);

  constructor() {
    this.resources = this._resources.asReadonly();

    this.resourceStats = computed<ResourceStats>(() => {
      const allResources = this._resources();
      const activeResources = allResources.filter((r) => r.status === 'Active');
      const onLeaveResources = allResources.filter((r) => r.status === 'On Leave');
      const totalUtilization = allResources.reduce((sum, r) => sum + r.utilizationRate, 0);

      return {
        totalResources: allResources.length,
        activeResources: activeResources.length,
        onLeaveResources: onLeaveResources.length,
        averageUtilization:
          allResources.length > 0 ? Math.round(totalUtilization / allResources.length) : 0,
      };
    });
  }

  public deactivate(resourceId: string): void {
    this._resources.update((list) =>
      list.map((r) => (r.id === resourceId ? { ...r, status: 'Inactive' as const } : r)),
    );
  }

  public activate(resourceId: string): void {
    this._resources.update((list) =>
      list.map((r) => (r.id === resourceId ? { ...r, status: 'Active' as const } : r)),
    );
  }

  public delete(resourceId: string): void {
    this._resources.update((list) => list.filter((r) => r.id !== resourceId));
  }
}
