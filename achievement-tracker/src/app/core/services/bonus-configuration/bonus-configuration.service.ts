import { Injectable } from '@angular/core';
import type { BonusConfigEntry } from '@core/types/bonus-configuration.types';

@Injectable({ providedIn: 'root' })
export class BonusConfigurationService {
  public async getConfigs(): Promise<BonusConfigEntry[]> {
    // TODO: replace with real API call
    return [];
  }

  public async saveConfigs(): Promise<void> {
    // TODO: replace with real API call
  }
}
