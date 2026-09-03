import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { signal } from '@angular/core';
import { SidebarUiService } from '@core/services/sidebar-ui/sidebar-ui.service';
import { UserService } from '@core/services/user/user.service';
import { ThemeService } from '@core/services/theme/theme.service';
import { AppShellComponent } from './app-shell.component';

const mockTheme = {
  isDark: signal(false),
  preference: signal<'light' | 'dark' | 'system'>('system'),
  cycle: vi.fn(),
  setPreference: vi.fn(),
};

const mockUserService = {
  fullName: signal('Patricia'),
  role: signal('Admin'),
};

describe('AppShellComponent', () => {
  let ui: SidebarUiService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AppShellComponent],
      providers: [
        SidebarUiService,
        { provide: UserService, useValue: mockUserService },
        { provide: ThemeService, useValue: mockTheme },
        provideRouter([
          { path: '', children: [] },
          { path: 'somewhere', children: [] },
        ]),
      ],
    });
    ui = TestBed.inject(SidebarUiService);
  });

  const create = () => {
    const fixture = TestBed.createComponent(AppShellComponent);
    fixture.detectChanges();
    return fixture;
  };

  it('renders the skip-to-content link pointing at #main-content', () => {
    const fixture = create();
    const skipLink = fixture.nativeElement.querySelector(
      'a[href="#main-content"]',
    ) as HTMLAnchorElement;
    expect(skipLink).toBeTruthy();
    expect(skipLink.textContent).toContain('Skip to main content');
  });

  it('only renders the mobile backdrop when the drawer is open', () => {
    const fixture = create();
    expect(fixture.nativeElement.querySelector('[aria-hidden="true"].fixed')).toBeNull();

    ui.toggleMobileDrawer();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[aria-hidden="true"].fixed')).toBeTruthy();
  });

  it('clicking the backdrop closes the mobile drawer', () => {
    ui.toggleMobileDrawer();
    const fixture = create();
    expect(ui.mobileOpen()).toBe(true);

    const backdrop = fixture.nativeElement.querySelector(
      '[aria-hidden="true"].fixed',
    ) as HTMLElement;
    backdrop.click();
    expect(ui.mobileOpen()).toBe(false);
  });

  it('closes the mobile drawer when a route navigation finishes', async () => {
    create();
    ui.toggleMobileDrawer();
    expect(ui.mobileOpen()).toBe(true);

    const router = TestBed.inject(Router);
    await router.navigateByUrl('/somewhere');

    expect(ui.mobileOpen()).toBe(false);
  });
});
