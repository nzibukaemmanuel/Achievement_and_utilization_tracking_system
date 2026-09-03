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

  it('toggleMobile flips mobileOpen on each call', () => {
    service.toggle('mobile');
    expect(service.mobileOpen()).toBe(true);
    service.toggle('mobile');
    expect(service.mobileOpen()).toBe(false);
  });

  it('closeMobile is idempotent and always lands on false', () => {
    service.toggle('mobile');
    service.closeMobile();
    expect(service.mobileOpen()).toBe(false);
    service.closeMobile();
    expect(service.mobileOpen()).toBe(false);
  });

  it('toggleCollapsed flips collapsed on each call', () => {
    service.toggle('collapsed');
    expect(service.collapsed()).toBe(true);
    service.toggle('collapsed');
    expect(service.collapsed()).toBe(false);
  });

  it('mobileOpen and collapsed move independently', () => {
    service.toggle('mobile');
    expect(service.collapsed()).toBe(false);
    service.toggle('collapsed');
    expect(service.mobileOpen()).toBe(true);
  });

  it('toggleTabletHidden flips tabletHidden on each call', () => {
    service.toggle('tabletHidden');
    expect(service.tabletHidden()).toBe(true);
    service.toggle('tabletHidden');
    expect(service.tabletHidden()).toBe(false);
  });

  it('tabletHidden moves independently of mobileOpen and collapsed', () => {
    service.toggle('tabletHidden');
    expect(service.mobileOpen()).toBe(false);
    expect(service.collapsed()).toBe(false);
  });
});
