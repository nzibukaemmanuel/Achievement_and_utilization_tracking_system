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

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly cookies = inject(CookieService);
  private readonly config = inject(AppConfigService);

  // Kept in memory only — never written to document.cookie.
  // ngx-cookie-service is a JS library and cannot set httpOnly cookies; those require a server.
  // Storing credentials in document.cookie exposes them to XSS.
  private _token: string | null = null;
  private _loggingOut = false;
  private _refresh$: Observable<boolean> | null = null;

  public get token(): string | null {
    return this._token;
  }

  public login(): void {
    window.location.href = `${this.config.ssoBaseUrl}${SSO_LOGIN_PATH}`;
  }

  public fetchToken(): Observable<LoginTokenResponse> {
    const url = `${this.config.ssoBaseUrl}${SSO_LOGIN_TOKEN_PATH}`;
    return this.http.post<LoginTokenResponse>(url, null, { withCredentials: true });
  }

  public refresh(): Observable<boolean> {
    if (!this._refresh$) {
      const url = `${this.config.ssoBaseUrl}${SSO_REFRESH_TOKEN_PATH}`;
      this._refresh$ = this.http
        .post<LoginTokenResponse>(url, null, { withCredentials: true })
        .pipe(
          tap((response) => {
            if (response.app_token) this.storeTokens(response);
          }),
          map((response) => !!response.app_token),
          catchError(() => of(false)),
          finalize(() => (this._refresh$ = null)),
          shareReplay(1),
        );
    }
    return this._refresh$;
  }

  public async initializeAuth(): Promise<void> {
    this.purgeLegacyCookies();

    if (this._token !== null) {
      return;
    }

    const response = await firstValueFrom(this.fetchToken().pipe(catchError(() => of(null))));

    if (response?.app_token) {
      this.storeTokens(response);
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

    this._token = null;
    this.clearCookies();

    const url = new URL(`${this.config.ssoBaseUrl}${SSO_LOGOUT_PATH}`);
    if (loginHint) url.searchParams.set('login-hint', loginHint);
    if (account) url.searchParams.set('account', account);
    url.searchParams.set('redirect-url', redirectUrl);

    window.location.href = url.toString();
  }

  private storeTokens(tokens: LoginTokenResponse): void {
    this._token = tokens.app_token ?? null;

    if (tokens.login_hint) {
      const expiresAtMs = this.coerceExpiresAtMs(tokens.expires_at);
      const expiresDate = expiresAtMs ? new Date(expiresAtMs) : undefined;
      const secure = window.location.protocol === 'https:';

      this.cookies.set('login-hint', tokens.login_hint, expiresDate, '/', undefined, secure, 'Lax');
    }
  }

  private clearCookies(): void {
    this.cookies.delete('login-hint', '/');
  }

  // Removes sensitive cookies written by a previous version of this service.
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

    // SSO typically returns epoch seconds. If the value looks like epoch milliseconds, keep it.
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
