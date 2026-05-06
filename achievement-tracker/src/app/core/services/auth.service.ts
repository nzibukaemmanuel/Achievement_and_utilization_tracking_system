import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import Cookies from 'js-cookie';
import { jwtDecode } from 'jwt-decode';
import { catchError, finalize, firstValueFrom, map, Observable, of, shareReplay, tap } from 'rxjs';
import { AppConfigService } from '@core/services/app-config.service';
import type { LoginTokenResponse } from '@core/types/auth.types';

const SSO_LOGIN_PATH = '/v2/login';
const SSO_LOGIN_TOKEN_PATH = '/login-token';
const SSO_LOGOUT_PATH = '/logout';
const SSO_REFRESH_TOKEN_PATH = '/refresh-token';

const COOKIE_APP_TOKEN = 'app-token';
const COOKIE_LOGIN_HINT = 'login-hint';
const COOKIE_REFRESH_TOKEN = 'ms-refresh-token';

const EXPIRY_SKEW_MS = 30_000;
const LOGIN_HINT_LIFETIME_MS = 24 * 60 * 60 * 1000;
const REFRESH_TOKEN_LIFETIME_MS = 24 * 60 * 60 * 1000;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly config = inject(AppConfigService);

  private _loggingOut = false;
  private _refreshRequest$: Observable<boolean> | null = null;

  public get token(): string | null {
    return this.isAuthenticated ? Cookies.get(COOKIE_APP_TOKEN) || null : null;
  }

  public get isAuthenticated(): boolean {
    const token = Cookies.get(COOKIE_APP_TOKEN);
    if (!token) return false;
    const expiresAtMs = this.getTokenExpiryMs(token);
    if (expiresAtMs === null) return false;
    return Date.now() < expiresAtMs - EXPIRY_SKEW_MS;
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
      const refreshToken = Cookies.get(COOKIE_REFRESH_TOKEN);
      const body = refreshToken ? { refresh_token: refreshToken } : null;

      this._refreshRequest$ = this.http
        .post<LoginTokenResponse>(url, body, { withCredentials: true })
        .pipe(
          map((response) => this.tryStoreTokens(response)),
          catchError(() => of(false)),
          tap((success) => {
            if (!success) this.clearAuth();
          }),
          finalize(() => (this._refreshRequest$ = null)),
          shareReplay(1),
        );
    }
    return this._refreshRequest$;
  }

  public async initializeAuth(): Promise<void> {
    if (this.isAuthenticated) {
      await this.handlePostLoginRedirect();
      return;
    }

    const response = await firstValueFrom(this.fetchToken().pipe(catchError(() => of(null))));

    if (response && this.tryStoreTokens(response)) {
      await this.handlePostLoginRedirect();
      return;
    }

    this.login();
  }

  public logout(options?: { account?: string; redirectUrl?: string }): void {
    if (this._loggingOut) return;
    this._loggingOut = true;

    const loginHint = Cookies.get(COOKIE_LOGIN_HINT);
    const account = options?.account ?? loginHint;
    const redirectUrl = options?.redirectUrl ?? `${window.location.origin}/`;

    this.clearAuth();

    const url = new URL(`${this.config.ssoBaseUrl}${SSO_LOGOUT_PATH}`);
    if (loginHint) url.searchParams.set('login-hint', loginHint);
    if (account) url.searchParams.set('account', account);
    url.searchParams.set('redirect-url', redirectUrl);

    window.location.href = url.toString();
  }

  private tryStoreTokens(tokens: LoginTokenResponse): boolean {
    if (!tokens.app_token) return false;

    const expiresAtMs = this.getTokenExpiryMs(tokens.app_token);
    if (expiresAtMs === null) return false;

    const secure = window.location.protocol === 'https:';
    const sameSite: 'Lax' | 'None' = secure ? 'None' : 'Lax';
    const tokenExpiry = new Date(expiresAtMs);
    const baseAttrs = { path: '/', secure, sameSite } as const;

    Cookies.set(COOKIE_APP_TOKEN, tokens.app_token, { ...baseAttrs, expires: tokenExpiry });

    if (tokens.ms_refresh_token) {
      const refreshExpiry = new Date(Date.now() + REFRESH_TOKEN_LIFETIME_MS);
      Cookies.set(COOKIE_REFRESH_TOKEN, tokens.ms_refresh_token, {
        ...baseAttrs,
        expires: refreshExpiry,
      });
    }

    if (tokens.login_hint) {
      const loginHintExpiry = new Date(Date.now() + LOGIN_HINT_LIFETIME_MS);
      Cookies.set(COOKIE_LOGIN_HINT, tokens.login_hint, {
        ...baseAttrs,
        expires: loginHintExpiry,
      });
    }

    return true;
  }

  private clearAuth(): void {
    Cookies.remove(COOKIE_APP_TOKEN, { path: '/' });
    Cookies.remove(COOKIE_LOGIN_HINT, { path: '/' });
    Cookies.remove(COOKIE_REFRESH_TOKEN, { path: '/' });
  }

  private async handlePostLoginRedirect(): Promise<void> {
    const returnTo = new URLSearchParams(window.location.search).get('return_to');
    if (!returnTo) return;
    try {
      await this.router.navigateByUrl(returnTo);
    } catch {
      window.location.href = returnTo;
    }
  }

  private getTokenExpiryMs(token: string): number | null {
    try {
      const { exp } = jwtDecode<{ exp?: number }>(token);
      return typeof exp === 'number' ? exp * 1000 : null;
    } catch {
      return null;
    }
  }

}
