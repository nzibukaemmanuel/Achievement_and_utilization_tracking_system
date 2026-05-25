import { TestBed } from '@angular/core/testing';
import { AppConfigService } from './app-config.service';

describe('AppConfigService', () => {
  let service: AppConfigService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [AppConfigService] });
    service = TestBed.inject(AppConfigService);
  });

  it('exposes the build-time SSO URL from the environment', () => {
    expect(service.ssoBaseUrl).toBe('https://amalitech-sso.amalitech-dev.net');
  });

  it('exposes the build-time GraphQL URL from the environment', () => {
    expect(service.graphqlUrl).toBeDefined();
    expect(typeof service.graphqlUrl).toBe('string');
  });
});
