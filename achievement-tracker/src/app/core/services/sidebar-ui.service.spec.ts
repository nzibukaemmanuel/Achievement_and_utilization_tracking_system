import { TestBed } from '@angular/core/testing';
import { SidebarUiService } from './sidebar-ui.service';

describe('SidebarUiService', () => {
  let service: SidebarUiService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [SidebarUiService] });
    service = TestBed.inject(SidebarUiService);
  });

  it('starts with mobile drawer closed and desktop sidebar expanded', () => {
    expect(service.mobileOpen()).toBe(false);
    expect(service.collapsed()).toBe(false);
  });

  it('toggleMobile flips mobileOpen on each call', () => {
    service.toggleMobile();
    expect(service.mobileOpen()).toBe(true);
    service.toggleMobile();
    expect(service.mobileOpen()).toBe(false);
  });

  it('closeMobile is idempotent and always lands on false', () => {
    service.toggleMobile();
    service.closeMobile();
    expect(service.mobileOpen()).toBe(false);
    service.closeMobile();
    expect(service.mobileOpen()).toBe(false);
  });

  it('toggleCollapsed flips collapsed on each call', () => {
    service.toggleCollapsed();
    expect(service.collapsed()).toBe(true);
    service.toggleCollapsed();
    expect(service.collapsed()).toBe(false);
  });

  it('mobileOpen and collapsed move independently', () => {
    service.toggleMobile();
    expect(service.collapsed()).toBe(false);
    service.toggleCollapsed();
    expect(service.mobileOpen()).toBe(true);
  });
});
