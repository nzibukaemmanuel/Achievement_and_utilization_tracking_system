import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { CookieService } from 'ngx-cookie-service';
import { catchError, finalize, firstValueFrom, map, Observable, of, shareReplay, tap } from 'rxjs';
import { AppConfigService } from '@core/services/app-config.service';
import type { LoginTokenResponse } from '@core/types/auth.types';

const SSO_LOGIN_PATH = '/v2/login';
const SSO_LOGIN_TOKEN_PATH = '/login-token';
const SSO_LOGOUT_PATH = '/logout';
const SSO_REFRESH_TOKEN_PATH = '/refresh-token';

const EXPIRY_SKEW_MS = 30_000;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly cookies = inject(CookieService);
  private readonly config = inject(AppConfigService);

  private _token: string | null = null;
  private _expiresAtMs: number | null = null;
  private _loggingOut = false;
  private _refreshRequest$: Observable<boolean> | null = null;

  public get token(): string | null {
    return this.hasFreshToken() ? this._token : null;
  }

  public get isAuthenticated(): boolean {
    return this.hasFreshToken();
  }

  public login(): void {
    window.location.href = `${this.config.ssoBaseUrl}${SSO_LOGIN_PATH}`;
  }

  public fetchToken(): Observable<LoginTokenResponse> {
    const url = `${this.config.ssoBaseUrl}${SSO_LOGIN_TOKEN_PATH}`;
    return this.http.post<LoginTokenResponse>(url, null, { withCredentials: true });
  }

  public refresh(): Observable<boolean> {
    if (!this._refreshRequest$) {
      const url = `${this.config.ssoBaseUrl}${SSO_REFRESH_TOKEN_PATH}`;
      this._refreshRequest$ = this.http
        .post<LoginTokenResponse>(url, null, { withCredentials: true })
        .pipe(
          map((response) => this.tryStoreTokens(response)),
          catchError(() => of(false)),
          tap((success) => {
            if (!success) this.clearTokens();
          }),
          finalize(() => (this._refreshRequest$ = null)),
          shareReplay(1),
        );
    }
    return this._refreshRequest$;
  }

  public async initializeAuth(): Promise<void> {
    this.purgeLegacyCookies();

    if (this.isAuthenticated) {
      return;
    }

    const response = await firstValueFrom(this.fetchToken().pipe(catchError(() => of(null))));

    if (response && this.tryStoreTokens(response)) {
      return;
    }

    await this.safeNavigateToLogin();
  }

  public logout(options?: { account?: string; redirectUrl?: string }): void {
    if (this._loggingOut) return;
    this._loggingOut = true;

    const loginHint = this.cookies.get('login-hint');
    const account = options?.account ?? loginHint;
    const redirectUrl = options?.redirectUrl ?? `${window.location.origin}/login`;

    this.clearTokens();
    this.clearCookies();

    const url = new URL(`${this.config.ssoBaseUrl}${SSO_LOGOUT_PATH}`);
    if (loginHint) url.searchParams.set('login-hint', loginHint);
    if (account) url.searchParams.set('account', account);
    url.searchParams.set('redirect-url', redirectUrl);

    window.location.href = url.toString();
  }

  private hasFreshToken(): boolean {
    if (this._token === null || this._expiresAtMs === null) return false;
    const now = Date.now();
    return now < this._expiresAtMs - EXPIRY_SKEW_MS;
  }

  private clearTokens(): void {
    this._token = null;
    this._expiresAtMs = null;
  }

  private tryStoreTokens(tokens: LoginTokenResponse): boolean {
    const expiresAtMs = this.coerceExpiresAtMs(tokens.expires_at);
    if (!tokens.app_token || expiresAtMs === null) {
      return false;
    }

    this._token = tokens.app_token;
    this._expiresAtMs = expiresAtMs;

    if (tokens.login_hint) {
      const secure = window.location.protocol === 'https:';
      this.cookies.set(
        'login-hint',
        tokens.login_hint,
        new Date(expiresAtMs),
        '/',
        undefined,
        secure,
        'Lax',
      );
    }

    return true;
  }

  private clearCookies(): void {
    this.cookies.delete('login-hint', '/');
  }

  private purgeLegacyCookies(): void {
    this.cookies.delete('app-token', '/');
    this.cookies.delete('ms-refresh-token', '/');
    this.cookies.delete('expires-at', '/');
  }

  private coerceExpiresAtMs(expiresAt: LoginTokenResponse['expires_at']): number | null {
    if (expiresAt === undefined || expiresAt === null || expiresAt === '') {
      return null;
    }

    const numeric = typeof expiresAt === 'number' ? expiresAt : Number(expiresAt);
    if (!Number.isFinite(numeric)) {
      return null;
    }

    return numeric > 1_000_000_000_000 ? numeric : numeric * 1000;
  }

  private async safeNavigateToLogin(): Promise<void> {
    try {
      if (this.router.url === '/login') {
        return;
      }
      await this.router.navigateByUrl('/login');
    } catch {
      window.location.href = '/login';
    }
  }
}
