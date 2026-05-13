import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ConfigurationsPageComponent } from './configurations-page.component';

describe('ConfigurationsPageComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ConfigurationsPageComponent],
      providers: [provideRouter([])],
    });
  });

  const create = () => {
    const fixture = TestBed.createComponent(ConfigurationsPageComponent);
    fixture.detectChanges();
    return fixture;
  };

  it('renders the page heading "Configurations"', () => {
    const fixture = create();
    const heading = fixture.nativeElement.querySelector('h1') as HTMLHeadingElement;
    expect(heading.textContent?.trim()).toBe('Configurations');
  });

  it('exposes an accessible label for the search input', () => {
    const fixture = create();
    const input = fixture.nativeElement.querySelector('#search-configurations') as HTMLInputElement;
    const label = fixture.nativeElement.querySelector(
      'label[for="search-configurations"]',
    ) as HTMLLabelElement;
    expect(input.placeholder).toBe('Search by framework name');
    expect(label.textContent?.trim()).toBe('Search by framework name');
  });

  it('renders three options on the filter dropdown', () => {
    const fixture = create();
    const select = fixture.nativeElement.querySelector('#filter-status') as HTMLSelectElement;
    expect(select.options.length).toBe(3);
    expect(select.options[0]?.textContent?.trim()).toBe('Filter by Status');
    expect(select.options[1]?.value).toBe('active');
    expect(select.options[2]?.value).toBe('inactive');
  });
});
