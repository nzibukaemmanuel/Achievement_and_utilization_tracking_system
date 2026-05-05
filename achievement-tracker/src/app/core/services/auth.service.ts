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

const COOKIE_APP_TOKEN = 'app-token';
const COOKIE_LOGIN_HINT = 'login-hint';
const COOKIE_REFRESH_TOKEN = 'ms-refresh-token';
const COOKIE_EXPIRES = 'expires';

const EXPIRY_SKEW_MS = 30_000;
const LOGIN_HINT_LIFETIME_MS = 24 * 60 * 60 * 1000;
const DEFAULT_LANDING_PATH = '/dashboard';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly cookies = inject(CookieService);
  private readonly config = inject(AppConfigService);

  private _loggingOut = false;
  private _refreshRequest$: Observable<boolean> | null = null;

  public get token(): string | null {
    return this.isAuthenticated ? this.cookies.get(COOKIE_APP_TOKEN) || null : null;
  }

  public get isAuthenticated(): boolean {
    if (!this.cookies.get(COOKIE_APP_TOKEN)) return false;
    const expiresAtMs = this.coerceExpiresAtMs(this.cookies.get(COOKIE_EXPIRES));
    if (expiresAtMs === null) return true;
    return Date.now() < expiresAtMs - EXPIRY_SKEW_MS;
  }

  public login(): void {
    window.location.href = `${this.config.ssoBaseUrl}${SSO_LOGIN_PATH}`;
  }

  // Spec docs say POST; the inline React example in the same docs uses GET.
  // Keeping POST until verified end-to-end (SSO team currently unreachable).
  // If this 405s in production, swap `post` -> `get`.
  public fetchToken(): Observable<LoginTokenResponse> {
    const url = `${this.config.ssoBaseUrl}${SSO_LOGIN_TOKEN_PATH}`;
    return this.http.post<LoginTokenResponse>(url, null, { withCredentials: true });
  }

  public refresh(): Observable<boolean> {
    if (!this._refreshRequest$) {
      const url = `${this.config.ssoBaseUrl}${SSO_REFRESH_TOKEN_PATH}`;
      const refreshToken = this.cookies.get(COOKIE_REFRESH_TOKEN);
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

    await this.safeNavigateToLogin();
  }

  public logout(options?: { account?: string; redirectUrl?: string }): void {
    if (this._loggingOut) return;
    this._loggingOut = true;

    const loginHint = this.cookies.get(COOKIE_LOGIN_HINT);
    const account = options?.account ?? loginHint;
    const redirectUrl = options?.redirectUrl ?? `${window.location.origin}/login`;

    this.clearAuth();

    const url = new URL(`${this.config.ssoBaseUrl}${SSO_LOGOUT_PATH}`);
    if (loginHint) url.searchParams.set('login-hint', loginHint);
    if (account) url.searchParams.set('account', account);
    url.searchParams.set('redirect-url', redirectUrl);

    window.location.href = url.toString();
  }

  private tryStoreTokens(tokens: LoginTokenResponse): boolean {
    const expiresAtMs = this.coerceExpiresAtMs(tokens.expires_at);
    if (!tokens.app_token || expiresAtMs === null) {
      return false;
    }

    const secure = window.location.protocol === 'https:';
    const sameSite: 'Lax' | 'None' = secure ? 'None' : 'Lax';
    const tokenExpiry = new Date(expiresAtMs);

    this.cookies.set(
      COOKIE_APP_TOKEN,
      tokens.app_token,
      tokenExpiry,
      '/',
      undefined,
      secure,
      sameSite,
    );
    this.cookies.set(
      COOKIE_EXPIRES,
      String(tokens.expires_at),
      tokenExpiry,
      '/',
      undefined,
      secure,
      sameSite,
    );

    if (tokens.ms_refresh_token) {
      this.cookies.set(
        COOKIE_REFRESH_TOKEN,
        tokens.ms_refresh_token,
        tokenExpiry,
        '/',
        undefined,
        secure,
        sameSite,
      );
    }

    if (tokens.login_hint) {
      const loginHintExpiry = new Date(Date.now() + LOGIN_HINT_LIFETIME_MS);
      this.cookies.set(
        COOKIE_LOGIN_HINT,
        tokens.login_hint,
        loginHintExpiry,
        '/',
        undefined,
        secure,
        sameSite,
      );
    }

    return true;
  }

  private clearAuth(): void {
    this.cookies.delete(COOKIE_APP_TOKEN, '/');
    this.cookies.delete(COOKIE_LOGIN_HINT, '/');
    this.cookies.delete(COOKIE_REFRESH_TOKEN, '/');
    this.cookies.delete(COOKIE_EXPIRES, '/');
  }

  private async handlePostLoginRedirect(): Promise<void> {
    if (!window.location.pathname.startsWith('/login')) {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const returnTo = params.get('return_to');
    const target = returnTo || DEFAULT_LANDING_PATH;
    try {
      await this.router.navigateByUrl(target);
    } catch {
      window.location.href = target;
    }
  }

  private coerceExpiresAtMs(expiresAt: string | number | null | undefined): number | null {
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
