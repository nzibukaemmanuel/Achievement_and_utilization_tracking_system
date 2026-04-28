import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { CookieService } from 'ngx-cookie-service';
import { catchError, firstValueFrom, of, throwError } from 'rxjs';
import { SSO_LOGIN_PATH, SSO_LOGIN_TOKEN_PATH, SSO_LOGOUT_PATH } from './auth.constants';
import { AppConfigService } from './app-config.service';

type LoginTokenResponse = {
  app_token?: string;
  ms_refresh_token?: string;
  login_hint?: string;
  expires_at?: string | number;
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly cookies = inject(CookieService);
  private readonly config = inject(AppConfigService);

  public login(): void {
    window.location.href = `${this.config.ssoBaseUrl}${SSO_LOGIN_PATH}`;
  }

  public fetchToken() {
    const url = `${this.config.ssoBaseUrl}${SSO_LOGIN_TOKEN_PATH}`;

    // Docs mention POST, but existing client examples use GET.
    // Try GET first, then fall back to POST when required.
    return this.http.get<LoginTokenResponse>(url, { withCredentials: true }).pipe(
      catchError((error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 405) {
          return this.http.post<LoginTokenResponse>(url, null, { withCredentials: true });
        }
        return throwError(() => error);
      }),
    );
  }

  public async initializeAuth(): Promise<void> {
    if (this.cookies.check('app-token')) {
      return;
    }

    const response = await firstValueFrom(this.fetchToken().pipe(catchError(() => of(null))));

    if (response?.app_token) {
      this.storeCookies(response);
      return;
    }

    await this.safeNavigateToLogin();
  }

  public logout(options?: { account?: string; redirectUrl?: string }): void {
    const loginHint = this.cookies.get('login-hint');
    const account = options?.account ?? loginHint;
    const redirectUrl = options?.redirectUrl ?? `${window.location.origin}/login`;

    this.clearCookies();

    const url = new URL(`${this.config.ssoBaseUrl}${SSO_LOGOUT_PATH}`);
    if (loginHint) {
      url.searchParams.set('login-hint', loginHint);
    }
    if (account) {
      url.searchParams.set('account', account);
    }
    url.searchParams.set('redirect-url', redirectUrl);

    window.location.href = url.toString();
  }

  private storeCookies(tokens: LoginTokenResponse): void {
    const expiresAtMs = this.coerceExpiresAtMs(tokens.expires_at);
    const expiresDate = expiresAtMs ? new Date(expiresAtMs) : undefined;

    const secure = window.location.protocol === 'https:';
    const sameSite: 'Lax' | 'Strict' | 'None' = 'Lax';
    const path = '/';

    if (tokens.app_token) {
      this.cookies.set(
        'app-token',
        tokens.app_token,
        expiresDate,
        path,
        undefined,
        secure,
        sameSite,
      );
    }
    if (tokens.ms_refresh_token) {
      this.cookies.set(
        'ms-refresh-token',
        tokens.ms_refresh_token,
        expiresDate,
        path,
        undefined,
        secure,
        sameSite,
      );
    }
    if (tokens.login_hint) {
      this.cookies.set(
        'login-hint',
        tokens.login_hint,
        expiresDate,
        path,
        undefined,
        secure,
        sameSite,
      );
    }
    if (tokens.expires_at !== undefined) {
      this.cookies.set(
        'expires-at',
        String(tokens.expires_at),
        expiresDate,
        path,
        undefined,
        secure,
        sameSite,
      );
    }
  }

  private clearCookies(): void {
    const path = '/';

    this.cookies.delete('app-token', path);
    this.cookies.delete('ms-refresh-token', path);
    this.cookies.delete('login-hint', path);
    this.cookies.delete('expires-at', path);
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
