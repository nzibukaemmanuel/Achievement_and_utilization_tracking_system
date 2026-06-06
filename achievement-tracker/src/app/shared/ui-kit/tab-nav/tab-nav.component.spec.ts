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
});
