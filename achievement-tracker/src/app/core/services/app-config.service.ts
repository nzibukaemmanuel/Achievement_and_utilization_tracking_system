import { Injectable } from '@angular/core';
import { environment } from '@environments/environment';

type RuntimeConfig = {
  ssoBaseUrl?: string;
};

@Injectable({ providedIn: 'root' })
export class AppConfigService {
  private _loadPromise: Promise<void> | null = null;
  private _ssoBaseUrl = environment.ssoBaseUrl;

  public get ssoBaseUrl(): string {
    return this._ssoBaseUrl;
  }

  public load(): Promise<void> {
    return (this._loadPromise ??= this._doLoad());
  }

  private async _doLoad(): Promise<void> {
    // Jest / non-browser environments may not have fetch.
    if (typeof fetch !== 'function') return;

    try {
      const response = await fetch('/config.json', { cache: 'no-store' });
      if (!response.ok) return;
      const { ssoBaseUrl } = (await response.json()) as RuntimeConfig;
      if (ssoBaseUrl) {
        this._ssoBaseUrl = this.normalizeBaseUrl(ssoBaseUrl);
      }
    } catch {
      // keep environment default
    }
  }

  private normalizeBaseUrl(value: string): string {
    return value.replace(/\/+$/, '');
  }
}
