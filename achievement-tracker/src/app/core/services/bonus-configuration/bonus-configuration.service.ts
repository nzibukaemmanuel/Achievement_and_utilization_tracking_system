import { Injectable } from '@angular/core';
import type { BonusConfigEntry } from '@core/types/bonus-configuration.types';

@Injectable({ providedIn: 'root' })
export class BonusConfigurationService {
  public getConfigs(): BonusConfigEntry[] {
    return [];
  }

  public saveConfigs(): void {
    throw new Error('Not implemented — use SeniorityLevelService instead.');
  }
}
