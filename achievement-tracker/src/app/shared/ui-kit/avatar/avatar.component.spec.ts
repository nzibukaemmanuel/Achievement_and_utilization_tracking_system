import { TestBed } from '@angular/core/testing';
import { AvatarComponent, AvatarSize } from './avatar.component';

describe('AvatarComponent', () => {
  const create = (initials: string, size?: AvatarSize) => {
    const fixture = TestBed.configureTestingModule({
      imports: [AvatarComponent],
    }).createComponent(AvatarComponent);

    fixture.componentRef.setInput('initials', initials);
    if (size) fixture.componentRef.setInput('size', size);
    fixture.detectChanges();
    return fixture;
  };

  it('renders the provided initials', () => {
    const fixture = create('KO');
    expect(fixture.nativeElement.textContent.trim()).toBe('KO');
  });

  it('defaults to the md size', () => {
    const fixture = create('KO');
    const div = fixture.nativeElement.querySelector('div');
    expect(div.className).toContain('h-12');
    expect(div.className).toContain('w-12');
  });

  it('applies the classes for the given size', () => {
    const fixture = create('KO', 'sm');
    const div = fixture.nativeElement.querySelector('div');
    expect(div.className).toContain('h-8');
    expect(div.className).toContain('w-8');
  });
});
