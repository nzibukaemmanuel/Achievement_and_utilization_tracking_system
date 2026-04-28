import { Injectable } from '@angular/core';

type RuntimeConfig = {
  ssoBaseUrl?: string;
};

@Injectable({ providedIn: 'root' })
export class AppConfigService {
  private loaded = false;
  private readonly defaults: Required<RuntimeConfig> = {
    // Safe default for local dev; deployments should override via /public/config.json.
    ssoBaseUrl: 'https://amalitech-sso.amalitech-dev.net',
  };

  private config: Required<RuntimeConfig> = { ...this.defaults };

  public get ssoBaseUrl(): string {
    return this.config.ssoBaseUrl;
  }

  public async load(): Promise<void> {
    if (this.loaded) {
      return;
    }

    this.loaded = true;

    // Jest / non-browser environments may not have fetch.
    if (typeof fetch !== 'function') {
      return;
    }

    try {
      const response = await fetch('/config.json', { cache: 'no-store' });
      if (!response.ok) {
        return;
      }

      const json = (await response.json()) as RuntimeConfig;
      this.config = {
        ssoBaseUrl: this.normalizeBaseUrl(json.ssoBaseUrl ?? this.defaults.ssoBaseUrl),
      };
    } catch {
      // No-op: keep defaults when config fetch fails.
    }
  }

  private normalizeBaseUrl(value: string): string {
    return value.replace(/\/+$/, '');
  }
}
