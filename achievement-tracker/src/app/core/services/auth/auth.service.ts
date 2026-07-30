import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import Cookies from 'js-cookie';
import { jwtDecode } from 'jwt-decode';
import { catchError, finalize, firstValueFrom, map, Observable, of, shareReplay, tap } from 'rxjs';
import { environment } from '@environments/environment';
import type { LoginTokenResponse } from '@core/types/auth.types';

const SSO_LOGIN_PATH = '/v2/login';
const SSO_LOGIN_TOKEN_PATH = '/login-token';
const SSO_LOGOUT_PATH = '/logout';
const SSO_REFRESH_TOKEN_PATH = '/refresh-token';

const COOKIE_APP_TOKEN = 'app-token';
const COOKIE_LOGIN_HINT = 'login-hint';
const COOKIE_REFRESH_TOKEN = 'ms-refresh-token';
const POST_LOGOUT_KEY = 'post-logout';
const POST_LOGIN_REDIRECT_KEY = 'post-login-redirect';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  private _refreshRequest$: Observable<boolean> | null = null;

  public get token(): string | null {
    const token = Cookies.get(COOKIE_APP_TOKEN);
    if (!token) return null;
    const expiresAtMs = this.getTokenExpiryMs(token);
    if (expiresAtMs === null || Date.now() >= expiresAtMs) return null;
    return token;
  }

  public get isAuthenticated(): boolean {
    return this.token !== null;
  }

  public login(): void {
    globalThis.location.href = `${environment.ssoBaseUrl}${SSO_LOGIN_PATH}`;
  }

  public fetchToken(): Observable<LoginTokenResponse> {
    const url = `${environment.ssoBaseUrl}${SSO_LOGIN_TOKEN_PATH}`;
    return this.http.post<LoginTokenResponse>(url, null, { withCredentials: true });
  }

  public refresh(): Observable<boolean> {
    if (!this._refreshRequest$) {
      const url = `${environment.ssoBaseUrl}${SSO_REFRESH_TOKEN_PATH}`;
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

  /** Stashes the route the user was trying to reach so it can be restored after login completes. */
  public setPostLoginRedirect(url: string): void {
    localStorage.setItem(POST_LOGIN_REDIRECT_KEY, url);
  }

  /** Reads and clears the stashed post-login destination, if any. */
  public consumePostLoginRedirect(): string | null {
    const url = localStorage.getItem(POST_LOGIN_REDIRECT_KEY);
    if (url) localStorage.removeItem(POST_LOGIN_REDIRECT_KEY);
    return url;
  }

  public async initializeAuth(): Promise<void> {
    if (this.isAuthenticated) return;

    if (localStorage.getItem(POST_LOGOUT_KEY)) {
      localStorage.removeItem(POST_LOGOUT_KEY);
      return;
    }

    const response = await firstValueFrom(this.fetchToken().pipe(catchError(() => of(null))));
    if (response && this.tryStoreTokens(response)) return;
    // No token — let the authGuard redirect to /login
  }

  public logout(options?: { account?: string; redirectUrl?: string }): void {
    const loginHint = Cookies.get(COOKIE_LOGIN_HINT);
    const account = options?.account ?? loginHint;
    const redirectUrl = options?.redirectUrl ?? `${globalThis.location.origin}/`;

    this.clearAuth();
    localStorage.setItem(POST_LOGOUT_KEY, '1');

    const url = new URL(`${environment.ssoBaseUrl}${SSO_LOGOUT_PATH}`);
    if (loginHint) url.searchParams.set('login-hint', loginHint);
    if (account) url.searchParams.set('account', account);
    url.searchParams.set('redirect-url', redirectUrl);

    globalThis.location.href = url.toString();
  }

  private tryStoreTokens(tokens: LoginTokenResponse): boolean {
    if (!tokens.app_token) return false;

    const expiresAtMs = this.getTokenExpiryMs(tokens.app_token);
    if (expiresAtMs === null) return false;

    const secure = globalThis.location.protocol === 'https:';
    const sameSite: 'Lax' | 'None' = secure ? 'None' : 'Lax';
    const tokenExpiry = new Date(expiresAtMs);
    const baseAttrs = { path: '/', secure, sameSite } as const;

    Cookies.set(COOKIE_APP_TOKEN, tokens.app_token, { ...baseAttrs, expires: tokenExpiry });

    if (tokens.ms_refresh_token) {
      const refreshExpiry = new Date();
      refreshExpiry.setDate(refreshExpiry.getDate() + 1);
      Cookies.set(COOKIE_REFRESH_TOKEN, tokens.ms_refresh_token, {
        ...baseAttrs,
        expires: refreshExpiry,
      });
    }

    if (tokens.login_hint) {
      Cookies.set(COOKIE_LOGIN_HINT, tokens.login_hint, {
        ...baseAttrs,
        expires: tokenExpiry,
      });
    }

    return true;
  }

  private clearAuth(): void {
    Cookies.remove(COOKIE_APP_TOKEN, { path: '/' });
    Cookies.remove(COOKIE_LOGIN_HINT, { path: '/' });
    Cookies.remove(COOKIE_REFRESH_TOKEN, { path: '/' });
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
