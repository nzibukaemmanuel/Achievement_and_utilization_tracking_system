import { TestBed } from '@angular/core/testing';
import { ResourceStatsCardComponent } from './resource-stats-card.component';

describe('ResourceStatsCardComponent', () => {
  const create = (label: string, value: number | string, iconSrc: string) => {
    const fixture = TestBed.createComponent(ResourceStatsCardComponent);
    fixture.componentRef.setInput('label', label);
    fixture.componentRef.setInput('value', value);
    fixture.componentRef.setInput('iconSrc', iconSrc);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ResourceStatsCardComponent],
    });
  });

  it('creates the component', () => {
    const fixture = create('Total Resources', 8, '/icons/monitor.svg');
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders the label text', () => {
    const fixture = create('Total Resources', 8, '/icons/monitor.svg');
    const labelEl = fixture.nativeElement.querySelector('span') as HTMLSpanElement;
    expect(labelEl.textContent?.trim()).toBe('Total Resources');
  });

  it('renders the value', () => {
    const fixture = create('Active Resources', 5, '/icons/monitor.svg');
    const spans = fixture.nativeElement.querySelectorAll('span') as NodeListOf<HTMLSpanElement>;
    const valueEl = spans[1];
    expect(valueEl.textContent?.trim()).toBe('5');
  });
});
