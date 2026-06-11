import { Injectable } from '@angular/core';
import type { BonusConfigEntry } from '@core/types/bonus-configuration.types';

@Injectable({ providedIn: 'root' })
export class BonusConfigurationService {
  async getConfigs(): Promise<BonusConfigEntry[]> {
    // TODO: replace with real API call
    return [];
  }

  async saveConfigs(_configs: BonusConfigEntry[]): Promise<void> {
    // TODO: replace with real API call
  }
}
