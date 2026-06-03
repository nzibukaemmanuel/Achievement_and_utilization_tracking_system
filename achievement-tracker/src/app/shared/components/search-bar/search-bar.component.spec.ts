import { TestBed } from '@angular/core/testing';
import { SearchBarComponent } from './search-bar.component';

describe('SearchBarComponent', () => {
  const create = (placeholder = 'Search...', value = '', inputId = '') => {
    const fixture = TestBed.createComponent(SearchBarComponent);
    fixture.componentRef.setInput('placeholder', placeholder);
    fixture.componentRef.setInput('value', value);
    fixture.componentRef.setInput('inputId', inputId);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SearchBarComponent],
    });
  });

  afterEach(() => vi.clearAllMocks());

  it('renders an input element', () => {
    const fixture = create();
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    expect(input).toBeTruthy();
  });

  it('sets the placeholder attribute on the input', () => {
    const fixture = create('Find resource');
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    expect(input.placeholder).toBe('Find resource');
  });

  it('sets the input value from the value input', () => {
    const fixture = create('Search...', 'Alice');
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    expect(input.value).toBe('Alice');
  });

  it('sets the id attribute from inputId input', () => {
    const fixture = create('Search...', '', 'my-search');
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    expect(input.id).toBe('my-search');
  });

  it('emits searchChange with the typed value on input event', () => {
    const fixture = create();
    const emitted: string[] = [];
    fixture.componentInstance.searchChange.subscribe((v) => emitted.push(v));

    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    input.value = 'hello';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(emitted).toHaveLength(1);
    expect(emitted[0]).toBe('hello');
  });

  it('emits searchSubmit with the current value on Enter keydown', () => {
    const fixture = create();
    const emitted: string[] = [];
    fixture.componentInstance.searchSubmit.subscribe((v) => emitted.push(v));

    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    input.value = 'submit-me';
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    fixture.detectChanges();

    expect(emitted).toHaveLength(1);
    expect(emitted[0]).toBe('submit-me');
  });

  it('does not emit searchSubmit on non-Enter keydown', () => {
    const fixture = create();
    const emitted: string[] = [];
    fixture.componentInstance.searchSubmit.subscribe((v) => emitted.push(v));

    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    input.value = 'typing';
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
    fixture.detectChanges();

    expect(emitted).toHaveLength(0);
  });
});
