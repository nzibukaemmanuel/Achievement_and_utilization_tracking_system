import { ErrorHandler, inject, Injectable } from '@angular/core';
import { environment } from '@environments/environment';
import type { RuntimeConfig } from '@core/types/app-config.interface';

@Injectable({ providedIn: 'root' })
export class AppConfigService {
  private readonly errorHandler = inject(ErrorHandler);
  private _loadPromise: Promise<void> | null = null;
  private _ssoBaseUrl = environment.ssoBaseUrl;
  private _graphqlUrl = environment.graphqlUrl;

  public get ssoBaseUrl(): string {
    return this._ssoBaseUrl;
  }

  public get graphqlUrl(): string {
    return this._graphqlUrl;
  }

  public load(): Promise<void> {
    this._loadPromise ??= this._doLoad();
    return this._loadPromise;
  }

  private async _doLoad(): Promise<void> {
    if (typeof fetch !== 'function') return;

    try {
      const response = await fetch('/config.json', { cache: 'no-store' });
      if (!response.ok) {
        this.errorHandler.handleError(
          new Error(`AppConfigService: /config.json returned ${response.status}`),
        );
        return;
      }
      const { ssoBaseUrl, graphqlUrl } = (await response.json()) as RuntimeConfig;
      if (ssoBaseUrl) {
        this._ssoBaseUrl = this.normalizeBaseUrl(ssoBaseUrl);
      }
      if (graphqlUrl) {
        this._graphqlUrl = graphqlUrl;
      }
    } catch (error) {
      this.errorHandler.handleError(
        new Error('AppConfigService: failed to load /config.json', { cause: error }),
      );
    }
  }

  private normalizeBaseUrl(value: string): string {
    let v = value.trim();
    while (v.endsWith('/')) v = v.slice(0, -1);
    return v;
  }
}
