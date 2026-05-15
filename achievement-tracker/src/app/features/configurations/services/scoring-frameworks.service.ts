import { Injectable, Signal, signal } from '@angular/core';
import { ScoringFramework } from '@configurations/types/scoring-framework.types';

@Injectable({ providedIn: 'root' })
export class ScoringFrameworksService {
  public readonly frameworks: Signal<ScoringFramework[]>;

  private readonly _frameworks = signal<ScoringFramework[]>([]);

  constructor() {
    this.frameworks = this._frameworks.asReadonly();
  }

  public add(weights: ScoringFramework['weights']): void {
    this._frameworks.update((current) => {
      const version = current.length + 1;
      const name = `IPT-V${version}`;
      return [...current, { id: crypto.randomUUID(), name, weights }];
    });
  }
}
