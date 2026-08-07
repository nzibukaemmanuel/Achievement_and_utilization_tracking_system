import { TestBed } from '@angular/core/testing';
import { BadgeColor, BadgeComponent } from './badge.component';

describe('BadgeComponent', () => {
  const create = (label: string, color?: BadgeColor) => {
    const fixture = TestBed.configureTestingModule({
      imports: [BadgeComponent],
    }).createComponent(BadgeComponent);

    fixture.componentRef.setInput('label', label);
    if (color) fixture.componentRef.setInput('color', color);
    fixture.detectChanges();
    return fixture;
  };

  it('renders the provided label', () => {
    const fixture = create('Draft');
    expect(fixture.nativeElement.textContent.trim()).toBe('Draft');
  });

  it('defaults to the gray color', () => {
    const fixture = create('Dropdown');
    const span = fixture.nativeElement.querySelector('span');
    expect(span.className).toContain('bg-brandGray-50');
  });

  it('applies the classes for the given color', () => {
    const fixture = create('NPS', 'red');
    const span = fixture.nativeElement.querySelector('span');
    expect(span.className).toContain('bg-brandError-50');
    expect(span.className).toContain('text-brandError-800');
  });
});
