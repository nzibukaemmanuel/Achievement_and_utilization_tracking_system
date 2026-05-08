import { TestBed } from '@angular/core/testing';
import { ErrorHandler } from '@angular/core';
import { AppConfigService } from './app-config.service';

describe('AppConfigService', () => {
  let service: AppConfigService;
  let handleError: ReturnType<typeof vi.fn>;

  const provide = () => {
    handleError = vi.fn();
    TestBed.configureTestingModule({
      providers: [AppConfigService, { provide: ErrorHandler, useValue: { handleError } }],
    });
    service = TestBed.inject(AppConfigService);
  };

  beforeEach(() => {
    provide();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('exposes the build-time SSO URL before load() runs', () => {
    expect(service.ssoBaseUrl).toBe('https://amalitech-sso.amalitech-dev.net');
  });

  it('memoises load() so /config.json is fetched once across parallel calls', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ssoBaseUrl: 'https://sso.example.com/' }), {
        status: 200,
      }),
    );

    await Promise.all([service.load(), service.load()]);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledWith('/config.json', { cache: 'no-store' });
    expect(service.ssoBaseUrl).toBe('https://sso.example.com');
  });

  it('strips trailing slashes from the runtime ssoBaseUrl', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ssoBaseUrl: 'https://sso.example.com///' }), {
        status: 200,
      }),
    );
    await service.load();
    expect(service.ssoBaseUrl).toBe('https://sso.example.com');
  });

  it('keeps the build-time URL when /config.json omits ssoBaseUrl', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({}), { status: 200 }),
    );
    await service.load();
    expect(service.ssoBaseUrl).toBe('https://amalitech-sso.amalitech-dev.net');
    expect(handleError).not.toHaveBeenCalled();
  });

  it('reports a non-OK response through the ErrorHandler without throwing', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('boom', { status: 500 }));
    await expect(service.load()).resolves.toBeUndefined();
    expect(handleError).toHaveBeenCalledTimes(1);
    expect((handleError.mock.calls[0][0] as Error).message).toContain('500');
  });

  it('reports a network failure through the ErrorHandler without throwing', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
    await expect(service.load()).resolves.toBeUndefined();
    expect(handleError).toHaveBeenCalledTimes(1);
    expect((handleError.mock.calls[0][0] as Error).message).toContain('failed to load');
  });

  it('skips fetch in environments without fetch', async () => {
    const original = globalThis.fetch;
    (globalThis as { fetch?: typeof fetch }).fetch = undefined;
    try {
      await expect(service.load()).resolves.toBeUndefined();
      expect(handleError).not.toHaveBeenCalled();
    } finally {
      globalThis.fetch = original;
    }
  });
});
