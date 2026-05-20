import { Injectable, Signal, signal } from '@angular/core';
import { ScoringFramework } from '@configurations/types/scoring-framework.types';
import { createScoringFramework } from '@configurations/data/scoring-framework.data';

@Injectable({ providedIn: 'root' })
export class ScoringFrameworksService {
  public readonly frameworks: Signal<ScoringFramework[]>;
  private readonly _frameworks = signal<ScoringFramework[]>([]);

  constructor() {
    this.frameworks = this._frameworks.asReadonly();
  }

  public add(weights: ScoringFramework['weights']): void {
    this._frameworks.update((current) => [
      ...current,
      createScoringFramework(current.length + 1, weights, this.formatDate(new Date())),
    ]);
  }

  public activate(id: string): void {
    this._frameworks.update((list) =>
      list.map((f) => (f.id === id ? { ...f, status: 'Active' } : f)),
    );
  }

  public deactivate(id: string): void {
    this._frameworks.update((list) =>
      list.map((f) => (f.id === id ? { ...f, status: 'Deactivated' } : f)),
    );
  }

  public delete(id: string): void {
    this._frameworks.update((list) => list.filter((f) => f.id !== id));
  }

  private formatDate(date: Date): string {
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }
}
