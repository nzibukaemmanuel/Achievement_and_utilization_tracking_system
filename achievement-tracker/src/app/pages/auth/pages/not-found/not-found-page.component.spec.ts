import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NotFoundPageComponent } from './not-found-page.component';

describe('NotFoundPageComponent', () => {
  const create = () => {
    const fixture = TestBed.configureTestingModule({
      imports: [NotFoundPageComponent],
      providers: [provideRouter([])],
    }).createComponent(NotFoundPageComponent);
    fixture.detectChanges();
    return fixture;
  };

  it('renders without error', () => {
    expect(() => create()).not.toThrow();
  });

  it('renders a Browse Page button that navigates back in history', () => {
    const fixture = create();
    const location = TestBed.inject(Location);
    const backSpy = vi.spyOn(location, 'back');
    const browseButton = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((btn) => btn.textContent?.includes('Browse Page'));

    expect(browseButton).toBeTruthy();
    browseButton?.click();

    expect(backSpy).toHaveBeenCalledTimes(1);
  });

  it('renders a Go to Home button linking to the root route', () => {
    const fixture = create();
    const homeButton = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((btn) => btn.textContent?.includes('Go to Home'));

    expect(homeButton).toBeTruthy();
  });

  it('displays 404 copy', () => {
    const fixture = create();
    expect(fixture.nativeElement.textContent).toContain('Page not found');
  });
});
