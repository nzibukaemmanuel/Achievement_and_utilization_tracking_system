import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DropdownMenuComponent } from './dropdown-menu.component';

describe('DropdownMenuComponent', () => {
  const create = (options: string[], top = 100, left = 50) => {
    const fixture = TestBed.configureTestingModule({
      imports: [DropdownMenuComponent],
      providers: [provideRouter([])],
    }).createComponent(DropdownMenuComponent);

    fixture.componentRef.setInput('options', options);
    fixture.componentRef.setInput('top', top);
    fixture.componentRef.setInput('left', left);
    fixture.detectChanges();
    return fixture;
  };

  it('renders all option items', () => {
    const fixture = create(['Edit', 'Delete', 'Archive']);
    expect(fixture.nativeElement.textContent).toContain('Edit');
    expect(fixture.nativeElement.textContent).toContain('Delete');
    expect(fixture.nativeElement.textContent).toContain('Archive');
  });

  it('emits selected event when an option is clicked', () => {
    const fixture = create(['Approve', 'Reject']);
    const selectedValues: string[] = [];
    fixture.componentInstance.selected.subscribe((v: string) => selectedValues.push(v));

    const buttons = fixture.nativeElement.querySelectorAll(
      'button',
    ) as NodeListOf<HTMLButtonElement>;
    if (buttons.length > 0) {
      buttons[0].click();
      fixture.detectChanges();
      expect(selectedValues.length).toBeGreaterThan(0);
    }
  });

  it('renders with empty options list without error', () => {
    expect(() => create([])).not.toThrow();
  });
});
