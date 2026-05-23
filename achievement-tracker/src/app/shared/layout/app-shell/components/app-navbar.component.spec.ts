import { TestBed } from '@angular/core/testing';
import { SidebarUiService } from '@core/services/sidebar-ui.service';
import { AppNavbarComponent } from './app-navbar.component';

describe('AppNavbarComponent', () => {
  let ui: SidebarUiService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AppNavbarComponent],
      providers: [SidebarUiService],
    });
    ui = TestBed.inject(SidebarUiService);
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
    const avatar = fixture.nativeElement.querySelector(
      'button[data-dropdown] > [aria-hidden="true"]',
    );
    expect(avatar?.textContent?.trim()).toBe('P');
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
});
