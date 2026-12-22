import { TestBed } from '@angular/core/testing';
import { EmptyStateComponent } from './empty-state.component';

describe('EmptyStateComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [EmptyStateComponent] });
  });

  it('renders the title in the h2 and the description in a paragraph', () => {
    const fixture = TestBed.createComponent(EmptyStateComponent);
    fixture.componentRef.setInput('title', 'Nothing Here Yet');
    fixture.componentRef.setInput('description', 'Add your first item.');
    fixture.componentRef.setInput('illustrationSrc', 'no-data.png');
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('h2')?.textContent).toContain('Nothing Here Yet');
    expect(root.querySelector('p')?.textContent).toContain('Add your first item.');
  });

  it('points the section aria-label at the title for screen readers', () => {
    const fixture = TestBed.createComponent(EmptyStateComponent);
    fixture.componentRef.setInput('title', 'Empty');
    fixture.componentRef.setInput('description', '');
    fixture.componentRef.setInput('illustrationSrc', 'x.png');
    fixture.detectChanges();

    const section = fixture.nativeElement.querySelector('section');
    expect(section?.getAttribute('aria-label')).toBe('Empty');
  });

  it('forwards illustrationSrc to the optimised img tag', () => {
    const fixture = TestBed.createComponent(EmptyStateComponent);
    fixture.componentRef.setInput('title', 't');
    fixture.componentRef.setInput('description', 'd');
    fixture.componentRef.setInput('illustrationSrc', 'no-data-illustration.png');
    fixture.detectChanges();

    const img = fixture.nativeElement.querySelector('img') as HTMLImageElement;
    expect(img.getAttribute('src') ?? '').toContain('no-data-illustration.png');
  });

  it('uses the small text by default', () => {
    const fixture = TestBed.createComponent(EmptyStateComponent);
    fixture.componentRef.setInput('title', 't');
    fixture.componentRef.setInput('description', 'd');
    fixture.componentRef.setInput('illustrationSrc', 'x.png');
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('h2')?.classList.contains('text-sm')).toBe(true);
    expect(root.querySelector('p')?.classList.contains('text-2xs')).toBe(true);
  });

  it('uses larger text when the size is large', () => {
    const fixture = TestBed.createComponent(EmptyStateComponent);
    fixture.componentRef.setInput('title', 't');
    fixture.componentRef.setInput('description', 'd');
    fixture.componentRef.setInput('illustrationSrc', 'x.png');
    fixture.componentRef.setInput('size', 'large');
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('h2')?.classList.contains('text-xl')).toBe(true);
    expect(root.querySelector('p')?.classList.contains('text-base')).toBe(true);
    expect(root.querySelector('h2')?.classList.contains('text-sm')).toBe(false);
  });
});
