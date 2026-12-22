import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SidebarUiService } from '@core/services/sidebar-ui/sidebar-ui.service';
import { AppSidebarComponent } from './app-sidebar.component';

describe('AppSidebarComponent', () => {
  let ui: SidebarUiService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AppSidebarComponent],
      providers: [SidebarUiService, provideRouter([])],
    });
    ui = TestBed.inject(SidebarUiService);
  });

  const create = () => {
    const fixture = TestBed.createComponent(AppSidebarComponent);
    fixture.detectChanges();
    return fixture;
  };

  it('renders the brand text "AUTS" by default', () => {
    const fixture = create();
    const brand = (fixture.nativeElement as HTMLElement).querySelector('span');
    expect(brand?.textContent?.trim()).toBe('AUTS');
  });

  it('renders all six default navigation items', () => {
    const fixture = create();
    const links = fixture.nativeElement.querySelectorAll('nav a');
    expect(links.length).toBe(6);

    const labels = Array.from(links as NodeListOf<HTMLAnchorElement>).map(
      (link) => link.textContent?.trim() ?? '',
    );
    expect(labels).toEqual([
      'Dashboard',
      'Resources',
      'Utilization Period',
      'Program Increment',
      'Bonus Calculator',
      'Configurations',
    ]);
  });

  it('toggles the desktop collapsed state when the collapse button is clicked', () => {
    const fixture = create();
    const buttons = fixture.nativeElement.querySelectorAll('button');
    // Last button in the template is the collapse toggle (mobile X is first).
    const collapseButton = buttons[buttons.length - 1] as HTMLButtonElement;

    expect(ui.collapsed()).toBe(false);
    collapseButton.click();
    expect(ui.collapsed()).toBe(true);
  });

  it('hides the tablet sidebar when the tablet hide button is clicked', () => {
    const fixture = create();
    const hideButton = fixture.nativeElement.querySelector(
      'button[aria-label="Hide sidebar"]',
    ) as HTMLButtonElement;

    expect(ui.tabletHidden()).toBe(false);
    hideButton.click();
    expect(ui.tabletHidden()).toBe(true);
  });

  it('closes the mobile drawer when the X button is clicked', () => {
    ui.toggleMobileDrawer();
    const fixture = create();
    const closeButton = fixture.nativeElement.querySelector('button') as HTMLButtonElement;

    expect(ui.mobileOpen()).toBe(true);
    closeButton.click();
    expect(ui.mobileOpen()).toBe(false);
  });

  it('closes the mobile drawer when the Escape key is pressed', () => {
    ui.toggleMobileDrawer();
    create();
    expect(ui.mobileOpen()).toBe(true);

    globalThis.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(ui.mobileOpen()).toBe(false);
  });

  it('Escape key is a no-op when the mobile drawer is already closed', () => {
    create();
    const closeSpy = vi.spyOn(ui, 'closeMobileDrawer');

    globalThis.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(closeSpy).not.toHaveBeenCalled();
  });
});
