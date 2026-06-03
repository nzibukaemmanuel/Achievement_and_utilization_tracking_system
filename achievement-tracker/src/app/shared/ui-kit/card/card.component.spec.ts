import { TestBed } from '@angular/core/testing';
import { CardComponent } from './card.component';

describe('CardComponent', () => {
  const create = (title: string) => {
    const fixture = TestBed.configureTestingModule({
      imports: [CardComponent],
    }).createComponent(CardComponent);

    fixture.componentRef.setInput('title', title);
    fixture.detectChanges();
    return fixture;
  };

  it('renders the provided title', () => {
    const fixture = create('Team Performance');
    expect(fixture.nativeElement.textContent).toContain('Team Performance');
  });

  it('renders a different title when changed', () => {
    const fixture = create('Utilization');
    expect(fixture.nativeElement.textContent).toContain('Utilization');
  });

  it('applies the flex class via host binding', () => {
    const fixture = create('Test');
    expect(fixture.nativeElement.classList).toContain('flex');
  });
});
