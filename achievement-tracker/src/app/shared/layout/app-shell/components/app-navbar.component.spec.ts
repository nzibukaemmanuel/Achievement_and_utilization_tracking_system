import { TestBed } from '@angular/core/testing';
import { SidebarUiService } from '@core/services/sidebar-ui/sidebar-ui.service';
import { AuthService } from '@core/services/auth/auth.service';
import { AppNavbarComponent } from './app-navbar.component';

describe('AppNavbarComponent', () => {
  let ui: SidebarUiService;
  let mockAuth: { logout: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockAuth = { logout: vi.fn() };

    TestBed.configureTestingModule({
      imports: [AppNavbarComponent],
      providers: [SidebarUiService, { provide: AuthService, useValue: mockAuth }],
    });

    ui = TestBed.inject(SidebarUiService);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  const createFixture = (name: string, role: string) => {
    const fixture = TestBed.createComponent(AppNavbarComponent);
    fixture.componentRef.setInput('name', name);
    fixture.componentRef.setInput('userRole', role);
    fixture.detectChanges();
    return fixture;
  };

  it('renders the user name and role text', () => {
    const fixture = createFixture('Patricia', 'Admin');
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Patricia');
    expect(text).toContain('Admin');
  });

  it('derives the avatar initial from the first character of name, uppercased', () => {
    const fixture = createFixture('patricia', 'Admin');
    const el: HTMLElement = fixture.nativeElement;
    // The initial is in the avatar div inside the dropdown button
    const avatarDiv = el.querySelector('button[data-dropdown] > div') as HTMLElement;
    expect(avatarDiv?.textContent?.trim()).toBe('P');
  });

  it('toggles the mobile drawer when the hamburger button is clicked', () => {
    const fixture = createFixture('Patricia', 'Admin');
    const hamburger = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(ui.mobileOpen()).toBe(false);
    hamburger.click();
    expect(ui.mobileOpen()).toBe(true);
  });

  it('hamburger aria-expanded reflects the current drawer state', () => {
    const fixture = createFixture('Patricia', 'Admin');
    const hamburger = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(hamburger.getAttribute('aria-expanded')).toBe('false');

    ui.toggle('mobile');
    fixture.detectChanges();
    expect(hamburger.getAttribute('aria-expanded')).toBe('true');
  });

  it('user dropdown is hidden by default', () => {
    const fixture = createFixture('Patricia', 'Admin');
    const el: HTMLElement = fixture.nativeElement;
    const dropdownPanel = el.querySelector('[data-dropdown] > div[class*="absolute"]');
    expect(dropdownPanel).toBeFalsy();
  });

  it('opens user dropdown when the user avatar button is clicked', () => {
    const fixture = createFixture('Patricia', 'Admin');
    const el: HTMLElement = fixture.nativeElement;
    const dropdownBtn = el.querySelector('button[data-dropdown]') as HTMLButtonElement;

    dropdownBtn.click();
    fixture.detectChanges();

    // Dropdown panel should now be visible
    const dropdownPanel = el.querySelector('div[data-dropdown].absolute');
    expect(dropdownPanel).toBeTruthy();
  });

  it('toggles dropdown aria-expanded when user button is clicked', () => {
    const fixture = createFixture('Patricia', 'Admin');
    const el: HTMLElement = fixture.nativeElement;
    const dropdownBtn = el.querySelector('button[data-dropdown]') as HTMLButtonElement;

    expect(dropdownBtn.getAttribute('aria-expanded')).toBe('false');
    dropdownBtn.click();
    fixture.detectChanges();
    expect(dropdownBtn.getAttribute('aria-expanded')).toBe('true');
  });

  it('calls auth.logout() when logout button is clicked', () => {
    const fixture = createFixture('Patricia', 'Admin');
    const el: HTMLElement = fixture.nativeElement;
    const component = fixture.componentInstance;

    // Open the dropdown first
    component['dropdownOpen'].set(true);
    fixture.detectChanges();

    const logoutBtn = el.querySelector('button[type="button"]:last-child') as HTMLButtonElement;
    logoutBtn.click();

    expect(mockAuth.logout).toHaveBeenCalledOnce();
  });

  it('closes dropdown when clicking outside (document click without data-dropdown)', () => {
    const fixture = createFixture('Patricia', 'Admin');
    const component = fixture.componentInstance;

    // Open the dropdown
    component['dropdownOpen'].set(true);
    fixture.detectChanges();
    expect(component['dropdownOpen']()).toBe(true);

    // Simulate a document click on an element that is NOT inside [data-dropdown]
    const outsideEl = document.createElement('div');
    document.body.appendChild(outsideEl);
    const event = new MouseEvent('click', { bubbles: true });
    Object.defineProperty(event, 'target', { value: outsideEl, writable: false });

    component['onDocumentClick'](event);
    fixture.detectChanges();

    expect(component['dropdownOpen']()).toBe(false);
    document.body.removeChild(outsideEl);
  });

  it('shows correct aria-label on the user info section', () => {
    const fixture = createFixture('Patricia', 'Admin');
    const el: HTMLElement = fixture.nativeElement;
    const userInfoDiv = el.querySelector('[aria-label]') as HTMLElement;
    expect(userInfoDiv?.getAttribute('aria-label')).toContain('Patricia');
    expect(userInfoDiv?.getAttribute('aria-label')).toContain('Admin');
  });

  it('uses an uppercase initial even when a lowercase name is provided', () => {
    const fixture = createFixture('kwame', 'Engineer');
    expect(fixture.componentInstance['initial']()).toBe('K');
  });
});
