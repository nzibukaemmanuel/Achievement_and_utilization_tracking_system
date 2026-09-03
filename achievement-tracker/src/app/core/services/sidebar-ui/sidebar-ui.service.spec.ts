import { TestBed } from '@angular/core/testing';
import { SidebarUiService } from './sidebar-ui.service';

describe('SidebarUiService', () => {
  let service: SidebarUiService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [SidebarUiService] });
    service = TestBed.inject(SidebarUiService);
  });

  it('starts with mobile drawer closed, desktop sidebar expanded, and tablet sidebar shown', () => {
    expect(service.mobileOpen()).toBe(false);
    expect(service.collapsed()).toBe(false);
    expect(service.tabletHidden()).toBe(false);
  });

  it('toggleMobileDrawer flips mobileOpen on each call', () => {
    service.toggleMobileDrawer();
    expect(service.mobileOpen()).toBe(true);
    service.toggleMobileDrawer();
    expect(service.mobileOpen()).toBe(false);
  });

  it('closeMobileDrawer is idempotent and always lands on false', () => {
    service.toggleMobileDrawer();
    service.closeMobileDrawer();
    expect(service.mobileOpen()).toBe(false);
    service.closeMobileDrawer();
    expect(service.mobileOpen()).toBe(false);
  });

  it('toggleCollapsed flips collapsed on each call', () => {
    service.toggleCollapsed();
    expect(service.collapsed()).toBe(true);
    service.toggleCollapsed();
    expect(service.collapsed()).toBe(false);
  });

  it('mobileOpen and collapsed move independently', () => {
    service.toggleMobileDrawer();
    expect(service.collapsed()).toBe(false);
    service.toggleCollapsed();
    expect(service.mobileOpen()).toBe(true);
  });

  it('toggleTabletHidden flips tabletHidden on each call', () => {
    service.toggleTabletHidden();
    expect(service.tabletHidden()).toBe(true);
    service.toggleTabletHidden();
    expect(service.tabletHidden()).toBe(false);
  });

  it('tabletHidden moves independently of mobileOpen and collapsed', () => {
    service.toggleTabletHidden();
    expect(service.mobileOpen()).toBe(false);
    expect(service.collapsed()).toBe(false);
  });
});
