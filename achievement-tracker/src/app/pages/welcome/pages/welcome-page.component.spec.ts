import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '@core/services/auth/auth.service';
import { SidebarUiService } from '@core/services/sidebar-ui/sidebar-ui.service';
import { ThemeService } from '@core/services/theme/theme.service';
import { UserService } from '@core/services/user/user.service';
import { WelcomePageComponent } from './welcome-page.component';

const mockTheme = {
  isDark: signal(false),
  preference: signal<'light' | 'dark' | 'system'>('system'),
  cycle: vi.fn(),
  setPreference: vi.fn(),
};

describe('WelcomePageComponent', () => {
  let mockAuth: { logout: ReturnType<typeof vi.fn> };
  let mockUser: {
    fullName: ReturnType<typeof signal<string>>;
    role: ReturnType<typeof signal<string>>;
  };

  beforeEach(() => {
    mockAuth = { logout: vi.fn() };
    mockUser = { fullName: signal('Jane Doe'), role: signal('EMPLOYEE') };

    TestBed.configureTestingModule({
      imports: [WelcomePageComponent],
      providers: [
        provideRouter([]),
        SidebarUiService,
        { provide: AuthService, useValue: mockAuth },
        { provide: UserService, useValue: mockUser },
        { provide: ThemeService, useValue: mockTheme },
      ],
    });
  });

  afterEach(() => vi.clearAllMocks());

  it('renders without errors', () => {
    const fixture = TestBed.createComponent(WelcomePageComponent);
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('derives the first name from the full name', () => {
    const fixture = TestBed.createComponent(WelcomePageComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance['firstName']()).toBe('Jane');
    expect(fixture.nativeElement.textContent).toContain('Jane');
  });

  it('formats the role for display', () => {
    const fixture = TestBed.createComponent(WelcomePageComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance['formattedRole']()).toBe('Employee');
    expect(fixture.nativeElement.textContent).toContain('Employee');
  });

  describe('back to app link', () => {
    it('hides the link for the Employee role', () => {
      const fixture = TestBed.createComponent(WelcomePageComponent);
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).not.toContain('Back to App');
    });

    it('shows the link for a non-Employee role', () => {
      mockUser.role.set('ADMIN');
      const fixture = TestBed.createComponent(WelcomePageComponent);
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('Back to App');
    });
  });

  describe('no-actions-configured notice', () => {
    it('shows the notice for the Employee role', () => {
      const fixture = TestBed.createComponent(WelcomePageComponent);
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain(
        "doesn't have any actions configured in AUTS yet",
      );
    });

    it('hides the notice for a non-Employee role', () => {
      mockUser.role.set('ADMIN');
      const fixture = TestBed.createComponent(WelcomePageComponent);
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).not.toContain(
        "doesn't have any actions configured in AUTS yet",
      );
    });
  });
});
