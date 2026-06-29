import { TestBed } from '@angular/core/testing';
import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { environment } from '@environments/environment';
import { AuthService } from '@core/services/auth/auth.service';
import { authInterceptor } from './auth.interceptor';

const SSO_BASE = environment.ssoBaseUrl;
const API_URL = 'https://auts-frontend.amalitech-dev.net/api/test';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let mockAuth: {
    token: string | null;
    refresh: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mockAuth = {
      token: null,
      refresh: vi.fn(),
      logout: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: mockAuth },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.clearAllMocks();
  });

  describe('SSO URL passthrough', () => {
    it('does not add Authorization header to SSO URL requests', () => {
      mockAuth.token = 'my-token';
      const ssoUrl = `${SSO_BASE}/some-endpoint`;

      http.get(ssoUrl).subscribe();

      const req = httpMock.expectOne(ssoUrl);
      expect(req.request.headers.has('Authorization')).toBe(false);
      req.flush({});
    });

    it('passes SSO requests through even when no token exists', () => {
      mockAuth.token = null;
      const ssoUrl = `${SSO_BASE}/refresh-token`;

      http.post(ssoUrl, null).subscribe();

      const req = httpMock.expectOne(ssoUrl);
      expect(req.request.headers.has('Authorization')).toBe(false);
      req.flush({});
    });

    it('passes SSO requests through for deep paths', () => {
      mockAuth.token = 'my-token';
      const ssoUrl = `${SSO_BASE}/oauth/token/introspect`;

      http.get(ssoUrl).subscribe();

      const req = httpMock.expectOne(ssoUrl);
      expect(req.request.headers.has('Authorization')).toBe(false);
      req.flush({});
    });
  });

  describe('non-SSO requests with token', () => {
    it('adds Authorization Bearer header when a token is present', () => {
      mockAuth.token = 'valid-token';

      http.get(API_URL).subscribe();

      const req = httpMock.expectOne(API_URL);
      expect(req.request.headers.get('Authorization')).toBe('Bearer valid-token');
      req.flush({});
    });

    it('does not add Authorization header when no token is present', () => {
      mockAuth.token = null;

      http.get(API_URL).subscribe();

      const req = httpMock.expectOne(API_URL);
      expect(req.request.headers.has('Authorization')).toBe(false);
      req.flush({});
    });

    it('still allows requests to proceed when the token is an empty string', () => {
      mockAuth.token = '';

      http.get(API_URL).subscribe();

      const req = httpMock.expectOne(API_URL);
      expect(req.request.headers.has('Authorization')).toBe(false);
      req.flush({});
    });

    it('adds Authorization header to POST requests', () => {
      mockAuth.token = 'post-token';

      http.post(API_URL, { data: 'value' }).subscribe();

      const req = httpMock.expectOne(API_URL);
      expect(req.request.headers.get('Authorization')).toBe('Bearer post-token');
      req.flush({ ok: true });
    });

    it('adds Authorization header to PUT requests', () => {
      mockAuth.token = 'put-token';

      http.put(API_URL, { data: 'value' }).subscribe();

      const req = httpMock.expectOne(API_URL);
      expect(req.request.headers.get('Authorization')).toBe('Bearer put-token');
      req.flush({ ok: true });
    });

    it('adds Authorization header to DELETE requests', () => {
      mockAuth.token = 'delete-token';

      http.delete(API_URL).subscribe();

      const req = httpMock.expectOne(API_URL);
      expect(req.request.headers.get('Authorization')).toBe('Bearer delete-token');
      req.flush({ ok: true });
    });
  });

  describe('401 handling', () => {
    it('retries with new token after successful refresh', () => {
      mockAuth.token = 'old-token';
      mockAuth.refresh.mockReturnValue(of(true));

      const results: unknown[] = [];
      http.get(API_URL).subscribe({ next: (v) => results.push(v) });

      const firstReq = httpMock.expectOne(API_URL);
      expect(firstReq.request.headers.get('Authorization')).toBe('Bearer old-token');

      mockAuth.token = 'new-token';
      firstReq.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

      const retryReq = httpMock.expectOne(API_URL);
      expect(retryReq.request.headers.get('Authorization')).toBe('Bearer new-token');
      retryReq.flush({ ok: true });

      expect(results).toHaveLength(1);
    });

    it('does not retry when the initial request is already authorized and succeeds', () => {
      mockAuth.token = 'stable-token';
      mockAuth.refresh.mockReturnValue(of(true));

      const results: unknown[] = [];
      http.get(API_URL).subscribe({ next: (v) => results.push(v) });

      const req = httpMock.expectOne(API_URL);
      expect(req.request.headers.get('Authorization')).toBe('Bearer stable-token');
      req.flush({ ok: true });

      expect(mockAuth.refresh).not.toHaveBeenCalled();
      expect(results).toHaveLength(1);
    });

    it('calls auth.logout() when refresh fails and re-throws error', () => {
      mockAuth.token = 'old-token';
      mockAuth.refresh.mockReturnValue(of(false));

      const errors: unknown[] = [];
      http.get(API_URL).subscribe({ error: (e) => errors.push(e) });

      const req = httpMock.expectOne(API_URL);
      req.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

      expect(mockAuth.logout).toHaveBeenCalledTimes(1);
      expect(errors).toHaveLength(1);
    });

    it('does not add auth header on retry when no token after refresh', () => {
      mockAuth.token = 'old-token';
      mockAuth.refresh.mockReturnValue(of(true));

      http.get(API_URL).subscribe({ error: () => {} });

      const firstReq = httpMock.expectOne(API_URL);
      mockAuth.token = null;
      firstReq.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

      const retryReq = httpMock.expectOne(API_URL);
      expect(retryReq.request.headers.has('Authorization')).toBe(false);
      retryReq.flush({});
    });

    it('calls refresh exactly once on a 401', () => {
      mockAuth.token = 'old-token';
      mockAuth.refresh.mockReturnValue(of(true));

      http.get(API_URL).subscribe({ error: () => {} });

      const firstReq = httpMock.expectOne(API_URL);
      mockAuth.token = 'new-token';
      firstReq.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

      const retryReq = httpMock.expectOne(API_URL);
      retryReq.flush({ ok: true });

      expect(mockAuth.refresh).toHaveBeenCalledTimes(1);
    });
  });

  describe('non-401 errors', () => {
    it('propagates non-401 errors without calling logout', () => {
      mockAuth.token = 'valid-token';

      const errors: HttpErrorResponse[] = [];
      http.get(API_URL).subscribe({ error: (e) => errors.push(e as HttpErrorResponse) });

      const req = httpMock.expectOne(API_URL);
      req.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

      expect(mockAuth.logout).not.toHaveBeenCalled();
      expect(mockAuth.refresh).not.toHaveBeenCalled();
      expect(errors[0]?.status).toBe(500);
    });

    it('propagates 403 errors without refresh or logout', () => {
      mockAuth.token = 'valid-token';

      const errors: HttpErrorResponse[] = [];
      http.get(API_URL).subscribe({ error: (e) => errors.push(e as HttpErrorResponse) });

      const req = httpMock.expectOne(API_URL);
      req.flush('Forbidden', { status: 403, statusText: 'Forbidden' });

      expect(mockAuth.logout).not.toHaveBeenCalled();
      expect(mockAuth.refresh).not.toHaveBeenCalled();
      expect(errors[0]?.status).toBe(403);
    });

    it('propagates 404 errors without refresh or logout', () => {
      mockAuth.token = 'valid-token';

      const errors: HttpErrorResponse[] = [];
      http.get(API_URL).subscribe({ error: (e) => errors.push(e as HttpErrorResponse) });

      const req = httpMock.expectOne(API_URL);
      req.flush('Not Found', { status: 404, statusText: 'Not Found' });

      expect(mockAuth.logout).not.toHaveBeenCalled();
      expect(mockAuth.refresh).not.toHaveBeenCalled();
      expect(errors[0]?.status).toBe(404);
    });

    it('propagates 400 bad request errors without refresh', () => {
      mockAuth.token = 'valid-token';

      const errors: HttpErrorResponse[] = [];
      http.post(API_URL, {}).subscribe({ error: (e) => errors.push(e as HttpErrorResponse) });

      const req = httpMock.expectOne(API_URL);
      req.flush('Bad Request', { status: 400, statusText: 'Bad Request' });

      expect(mockAuth.refresh).not.toHaveBeenCalled();
      expect(errors[0]?.status).toBe(400);
    });
  });
});
