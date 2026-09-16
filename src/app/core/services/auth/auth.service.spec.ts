import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import Cookies from 'js-cookie';
import { jwtDecode } from 'jwt-decode';
import { firstValueFrom } from 'rxjs';
import { environment } from '@environments/environment';
import { AuthService } from './auth.service';

vi.mock('jwt-decode', () => ({
  jwtDecode: vi.fn(),
}));

const localStorageStore: Record<string, string> = {};
const localStorageMock = {
  getItem: (k: string) => localStorageStore[k] ?? null,
  setItem: (k: string, v: string) => {
    localStorageStore[k] = v;
  },
  removeItem: (k: string) => {
    delete localStorageStore[k];
  },
  clear: () => {
    Object.keys(localStorageStore).forEach((k) => delete localStorageStore[k]);
  },
};

beforeAll(() => {
  vi.stubGlobal('localStorage', localStorageMock);
});

afterAll(() => {
  vi.unstubAllGlobals();
});

const mockJwtDecode = vi.mocked(jwtDecode);

const SSO_BASE = environment.ssoBaseUrl;

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;
  let cookieJar: Record<string, string>;
  let originalLocation: Location;

  const fakeJwt = (overrides: { exp?: number } = {}) => {
    const payload = { exp: overrides.exp ?? Math.floor(Date.now() / 1000) + 3600 };
    return { payload, token: `header.${btoa(JSON.stringify(payload))}.sig` };
  };

  const noExpToken = () => `header.${btoa(JSON.stringify({ sub: 'user' }))}.sig`;

  beforeEach(() => {
    cookieJar = {};
    vi.spyOn(Cookies, 'get').mockImplementation(((name?: string) =>
      name === undefined ? { ...cookieJar } : cookieJar[name]) as () => {
      [key: string]: string;
    });
    vi.spyOn(Cookies, 'set').mockImplementation((name: string, value: string) => {
      cookieJar[name] = value;
      return undefined;
    });
    vi.spyOn(Cookies, 'remove').mockImplementation((name: string) => {
      delete cookieJar[name];
    });

    originalLocation = globalThis.location;
    Object.defineProperty(globalThis, 'location', {
      configurable: true,
      writable: true,
      value: { href: '', origin: 'http://localhost', protocol: 'http:' },
    });

    TestBed.configureTestingModule({
      providers: [AuthService, provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    vi.clearAllMocks();
    localStorage.clear();
    Object.defineProperty(globalThis, 'location', {
      configurable: true,
      writable: true,
      value: originalLocation,
    });
  });

  describe('token / isAuthenticated', () => {
    it('returns null when the app-token cookie is missing', () => {
      expect(service.token).toBeNull();
      expect(service.isAuthenticated).toBe(false);
    });

    it('returns null when the token cannot be decoded', () => {
      cookieJar['app-token'] = 'not-a-jwt';
      mockJwtDecode.mockImplementation(() => {
        throw new Error('decode failed');
      });
      expect(service.token).toBeNull();
    });

    it('returns null when the token has no exp claim', () => {
      cookieJar['app-token'] = noExpToken();
      mockJwtDecode.mockReturnValue({});
      expect(service.token).toBeNull();
    });

    it('returns null when the token is expired', () => {
      const { token, payload } = fakeJwt({ exp: Math.floor(Date.now() / 1000) - 60 });
      cookieJar['app-token'] = token;
      mockJwtDecode.mockReturnValue(payload);
      expect(service.token).toBeNull();
      expect(service.isAuthenticated).toBe(false);
    });

    it('returns the token and reports authenticated when the token is valid', () => {
      const { token, payload } = fakeJwt();
      cookieJar['app-token'] = token;
      mockJwtDecode.mockReturnValue(payload);
      expect(service.token).toBe(token);
      expect(service.isAuthenticated).toBe(true);
    });
  });

  describe('login', () => {
    it('redirects the browser to the SSO login URL', () => {
      service.login();
      expect(globalThis.location.href).toBe(`${SSO_BASE}/v2/login`);
    });
  });

  describe('fetchToken', () => {
    it('POSTs to /login-token with credentials enabled', async () => {
      const promise = firstValueFrom(service.fetchToken());
      const req = http.expectOne(`${SSO_BASE}/login-token`);
      expect(req.request.method).toBe('POST');
      expect(req.request.withCredentials).toBe(true);
      req.flush({ app_token: 'value' });
      await expect(promise).resolves.toEqual({ app_token: 'value' });
    });
  });

  describe('refresh', () => {
    it('stores fresh tokens, returns true, and dedupes parallel calls', async () => {
      const { token, payload } = fakeJwt();
      mockJwtDecode.mockReturnValue(payload);
      cookieJar['ms-refresh-token'] = 'rt-1';

      const a = firstValueFrom(service.refresh());
      const b = firstValueFrom(service.refresh());

      const req = http.expectOne(`${SSO_BASE}/refresh-token`);
      expect(req.request.body).toEqual({ refresh_token: 'rt-1' });
      req.flush({ app_token: token, ms_refresh_token: 'rt-2', login_hint: 'user@x' });

      await expect(a).resolves.toBe(true);
      await expect(b).resolves.toBe(true);
      expect(cookieJar['app-token']).toBe(token);
      expect(cookieJar['ms-refresh-token']).toBe('rt-2');
      expect(cookieJar['login-hint']).toBe('user@x');
    });

    it('sends a null body when no refresh-token cookie is present', async () => {
      const promise = firstValueFrom(service.refresh());
      const req = http.expectOne(`${SSO_BASE}/refresh-token`);
      expect(req.request.body).toBeNull();
      req.flush({});
      await expect(promise).resolves.toBe(false);
    });

    it('clears auth and resolves false when the refresh request errors', async () => {
      cookieJar['app-token'] = 'old';
      cookieJar['login-hint'] = 'user';
      cookieJar['ms-refresh-token'] = 'rt';

      const promise = firstValueFrom(service.refresh());
      const req = http.expectOne(`${SSO_BASE}/refresh-token`);
      req.error(new ProgressEvent('error'));

      await expect(promise).resolves.toBe(false);
      expect(cookieJar).toEqual({});
    });

    it('clears auth when the response carries no app_token', async () => {
      cookieJar['app-token'] = 'old';
      const promise = firstValueFrom(service.refresh());
      http.expectOne(`${SSO_BASE}/refresh-token`).flush({});
      await expect(promise).resolves.toBe(false);
      expect(cookieJar).toEqual({});
    });

    it('reissues the request after a previous refresh settles', async () => {
      firstValueFrom(service.refresh());
      http.expectOne(`${SSO_BASE}/refresh-token`).flush({});
      // settle finalize() — the next call must produce a fresh HTTP request
      await Promise.resolve();
      firstValueFrom(service.refresh());
      const req = http.expectOne(`${SSO_BASE}/refresh-token`);
      req.flush({});
    });
  });

  describe('initializeAuth', () => {
    it('returns immediately when already authenticated', async () => {
      const { token, payload } = fakeJwt();
      cookieJar['app-token'] = token;
      mockJwtDecode.mockReturnValue(payload);
      const spy = vi.spyOn(service, 'fetchToken');
      await service.initializeAuth();
      expect(spy).not.toHaveBeenCalled();
      expect(globalThis.location.href).toBe('');
    });

    it('stores tokens from /login-token and skips redirect', async () => {
      const { token, payload } = fakeJwt();
      mockJwtDecode.mockReturnValue(payload);
      const promise = service.initializeAuth();
      http.expectOne(`${SSO_BASE}/login-token`).flush({ app_token: token });
      await promise;
      expect(cookieJar['app-token']).toBe(token);
      expect(globalThis.location.href).toBe('');
    });

    it('completes without redirect when /login-token errors', async () => {
      const promise = service.initializeAuth();
      http.expectOne(`${SSO_BASE}/login-token`).error(new ProgressEvent('error'));
      await promise;
      expect(globalThis.location.href).toBe('');
    });

    it('completes without redirect when /login-token returns no app_token', async () => {
      const promise = service.initializeAuth();
      http.expectOne(`${SSO_BASE}/login-token`).flush({});
      await promise;
      expect(globalThis.location.href).toBe('');
    });

    it('returns immediately when the post-logout marker is present', async () => {
      localStorage.setItem('post-logout', '1');

      const fetchSpy = vi.spyOn(service, 'fetchToken');

      await service.initializeAuth();

      expect(fetchSpy).not.toHaveBeenCalled();
      expect(localStorage.getItem('post-logout')).toBeNull();
      expect(globalThis.location.href).toBe('');
    });
  });

  describe('postLoginRedirect', () => {
    it('returns null when nothing has been stashed', () => {
      expect(service.consumePostLoginRedirect()).toBeNull();
    });

    it('returns the stashed url and clears it', () => {
      service.setPostLoginRedirect('/configurations');

      expect(service.consumePostLoginRedirect()).toBe('/configurations');
      expect(service.consumePostLoginRedirect()).toBeNull();
    });
  });

  describe('logout', () => {
    it('clears cookies and navigates to /logout with the login-hint and a default redirect-url', () => {
      cookieJar['app-token'] = 'a';
      cookieJar['login-hint'] = 'user@x';

      service.logout();

      expect(cookieJar).toEqual({});
      const url = new URL(globalThis.location.href);
      expect(url.origin + url.pathname).toBe(`${SSO_BASE}/logout`);
      expect(url.searchParams.get('login-hint')).toBe('user@x');
      expect(url.searchParams.get('account')).toBe('user@x');
      expect(url.searchParams.get('redirect-url')).toBe('http://localhost/');
    });

    it('honours explicit account and redirectUrl overrides', () => {
      service.logout({ account: 'alt@x', redirectUrl: 'https://app/post' });
      const url = new URL(globalThis.location.href);
      expect(url.searchParams.get('account')).toBe('alt@x');
      expect(url.searchParams.get('redirect-url')).toBe('https://app/post');
      expect(url.searchParams.has('login-hint')).toBe(false);
    });

    it('omits the account query param when no login hint or override is available', () => {
      service.logout({ redirectUrl: 'https://app/post' });
      const url = new URL(globalThis.location.href);

      expect(url.searchParams.has('login-hint')).toBe(false);
      expect(url.searchParams.has('account')).toBe(false);
      expect(url.searchParams.get('redirect-url')).toBe('https://app/post');
    });
  });
});
