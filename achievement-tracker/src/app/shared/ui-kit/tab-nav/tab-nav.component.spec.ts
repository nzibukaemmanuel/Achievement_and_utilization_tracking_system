import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TabNavComponent } from './tab-nav.component';

describe('TabNavComponent', () => {
  let fixture: ComponentFixture<TabNavComponent>;
  let component: TabNavComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TabNavComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(TabNavComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    fixture.componentRef.setInput('tabs', []);
    expect(component).toBeTruthy();
  });

  it('should render only visible tabs', () => {
    fixture.componentRef.setInput('tabs', [
      { label: 'Tab A', route: 'a' },
      { label: 'Tab B', route: 'b', visible: false },
    ]);
    fixture.detectChanges();
    const links: NodeListOf<HTMLAnchorElement> = fixture.nativeElement.querySelectorAll('a');
    expect(links.length).toBe(1);
    expect(links[0].textContent?.trim()).toBe('Tab A');
  });

  it('renders click-based tabs (no route) as buttons', () => {
    fixture.componentRef.setInput('tabs', [
      { label: 'Client', value: 'client' },
      { label: 'Internal', value: 'internal' },
    ]);
    fixture.detectChanges();

    const buttons: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('button[role="tab"]');
    expect(buttons.length).toBe(2);
    expect(fixture.nativeElement.querySelectorAll('a').length).toBe(0);
  });

  it('marks the button tab matching activeValue as selected', () => {
    fixture.componentRef.setInput('tabs', [
      { label: 'Client', value: 'client' },
      { label: 'Internal', value: 'internal' },
    ]);
    fixture.componentRef.setInput('activeValue', 'internal');
    fixture.detectChanges();

    const buttons: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('button[role="tab"]');
    expect(buttons[0].getAttribute('aria-selected')).toBe('false');
    expect(buttons[1].getAttribute('aria-selected')).toBe('true');
  });

  it('emits tabSelected with the tab value when a button tab is clicked', () => {
    fixture.componentRef.setInput('tabs', [{ label: 'Internal', value: 'internal' }]);
    fixture.detectChanges();
    const emitted: string[] = [];
    component.tabSelected.subscribe((value) => emitted.push(value));

    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button[role="tab"]');
    button.click();

    expect(emitted).toEqual(['internal']);
  });

  it('emits the label as the fallback value when a tab has no value', () => {
    fixture.componentRef.setInput('tabs', [{ label: 'Internal' }]);
    fixture.detectChanges();
    const emitted: string[] = [];
    component.tabSelected.subscribe((value) => emitted.push(value));

    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button[role="tab"]');
    button.click();

    expect(emitted).toEqual(['Internal']);
  });
});
