import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class BonusConfigurationActionsService {
  private readonly _saveCounter = signal(0);
  private readonly _cancelCounter = signal(0);
  public readonly saveCounter = this._saveCounter.asReadonly();
  public readonly cancelCounter = this._cancelCounter.asReadonly();
  public readonly saving = signal(false);
  public readonly hasChanges = signal(false);
  public readonly editing = signal(false);

  public requestSave(): void {
    this._saveCounter.update((n) => n + 1);
  }

  public requestCancel(): void {
    this._cancelCounter.update((n) => n + 1);
  }
}
