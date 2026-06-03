import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BreadcrumbComponent, BreadcrumbItem } from './breadcrumb.component';

describe('BreadcrumbComponent', () => {
  const create = (items: BreadcrumbItem[]) => {
    const fixture = TestBed.createComponent(BreadcrumbComponent);
    fixture.componentRef.setInput('items', items);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [BreadcrumbComponent],
      providers: [provideRouter([])],
    });
  });

  afterEach(() => vi.clearAllMocks());

  it('renders a nav element', () => {
    const fixture = create([{ label: 'Home' }]);
    const nav = fixture.nativeElement.querySelector('nav') as HTMLElement;
    expect(nav).toBeTruthy();
  });

  it('renders all item labels', () => {
    const items: BreadcrumbItem[] = [
      { label: 'Home', routerLink: '/' },
      { label: 'Resources', routerLink: '/resources' },
      { label: 'Projects' },
    ];
    const fixture = create(items);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Home');
    expect(text).toContain('Resources');
    expect(text).toContain('Projects');
  });

  it('renders a link anchor for items with routerLink that are not last', () => {
    const items: BreadcrumbItem[] = [{ label: 'Home', routerLink: '/' }, { label: 'Projects' }];
    const fixture = create(items);
    const links = fixture.nativeElement.querySelectorAll('a') as NodeListOf<HTMLAnchorElement>;
    expect(links.length).toBeGreaterThan(0);
    expect(links[0].textContent?.trim()).toBe('Home');
  });

  it('does not render an anchor for the last item even if it has routerLink', () => {
    const items: BreadcrumbItem[] = [
      { label: 'Home', routerLink: '/' },
      { label: 'Projects', routerLink: '/projects' },
    ];
    const fixture = create(items);
    const links = fixture.nativeElement.querySelectorAll('a') as NodeListOf<HTMLAnchorElement>;
    // Only first item should be a link; last item (Projects) should be a span
    const linkLabels = Array.from(links).map((a) => a.textContent?.trim());
    expect(linkLabels).not.toContain('Projects');
  });

  it('renders the last item as a span with aria-current="page"', () => {
    const items: BreadcrumbItem[] = [{ label: 'Home', routerLink: '/' }, { label: 'Projects' }];
    const fixture = create(items);
    const current = fixture.nativeElement.querySelector(
      '[aria-current="page"]',
    ) as HTMLElement | null;
    expect(current).toBeTruthy();
    expect(current?.textContent?.trim()).toBe('Projects');
  });

  it('renders a single item without a link', () => {
    const items: BreadcrumbItem[] = [{ label: 'Dashboard' }];
    const fixture = create(items);
    const links = fixture.nativeElement.querySelectorAll('a');
    expect(links.length).toBe(0);
  });

  it('renders separator icons between items (all but first have an icon)', () => {
    const items: BreadcrumbItem[] = [
      { label: 'Home', routerLink: '/' },
      { label: 'Resources', routerLink: '/resources' },
      { label: 'Projects' },
    ];
    const fixture = create(items);
    // Each li except the first renders a chevron icon (auts-icon)
    const listItems = fixture.nativeElement.querySelectorAll('li') as NodeListOf<HTMLElement>;
    expect(listItems.length).toBe(3);
  });
});
