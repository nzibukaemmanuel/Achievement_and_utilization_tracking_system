import { TestBed } from '@angular/core/testing';
import { SearchBarComponent } from './search-bar.component';

const DEBOUNCE_MS = 300;

describe('SearchBarComponent', () => {
  const create = (placeholder = 'Search...', value = '', inputId = '') => {
    const fixture = TestBed.createComponent(SearchBarComponent);
    fixture.componentRef.setInput('placeholder', placeholder);
    fixture.componentRef.setInput('value', value);
    fixture.componentRef.setInput('inputId', inputId);
    fixture.detectChanges();
    return fixture;
  };

  const typeInto = (input: HTMLInputElement, value: string) => {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [SearchBarComponent] });
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('renders an input element', () => {
    const fixture = create();
    expect(fixture.nativeElement.querySelector('input')).toBeTruthy();
  });

  it('sets the placeholder attribute on the input', () => {
    const fixture = create('Find resource');
    expect(fixture.nativeElement.querySelector('input').placeholder).toBe('Find resource');
  });

  it('sets the input value from the value input', () => {
    const fixture = create('Search...', 'Alice');
    expect(fixture.nativeElement.querySelector('input').value).toBe('Alice');
  });

  it('sets the id attribute from inputId input', () => {
    const fixture = create('Search...', '', 'my-search');
    expect(fixture.nativeElement.querySelector('input').id).toBe('my-search');
  });

  it('does not emit searchChange immediately on input', () => {
    const fixture = create();
    const emitted: string[] = [];
    fixture.componentInstance.searchChange.subscribe((v) => emitted.push(v));

    typeInto(fixture.nativeElement.querySelector('input'), 'hello');
    fixture.detectChanges();

    expect(emitted).toHaveLength(0);
  });

  it('emits searchChange after the debounce interval', () => {
    const fixture = create();
    const emitted: string[] = [];
    fixture.componentInstance.searchChange.subscribe((v) => emitted.push(v));

    typeInto(fixture.nativeElement.querySelector('input'), 'hello');
    vi.advanceTimersByTime(DEBOUNCE_MS);

    expect(emitted).toHaveLength(1);
    expect(emitted[0]).toBe('hello');
  });

  it('only emits the last value when typing faster than the debounce interval', () => {
    const fixture = create();
    const emitted: string[] = [];
    fixture.componentInstance.searchChange.subscribe((v) => emitted.push(v));
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;

    typeInto(input, 'a');
    vi.advanceTimersByTime(100);
    typeInto(input, 'ab');
    vi.advanceTimersByTime(100);
    typeInto(input, 'abc');
    vi.advanceTimersByTime(DEBOUNCE_MS);

    expect(emitted).toHaveLength(1);
    expect(emitted[0]).toBe('abc');
  });

  it('emits immediately when the clear button is clicked without waiting for the debounce', () => {
    const fixture = create('Search...', 'existing');
    const emitted: string[] = [];
    fixture.componentInstance.searchChange.subscribe((v) => emitted.push(v));

    const clearBtn = fixture.nativeElement.querySelector(
      'button[aria-label="Clear search"]',
    ) as HTMLButtonElement;
    clearBtn.click();
    fixture.detectChanges();

    expect(emitted).toHaveLength(1);
    expect(emitted[0]).toBe('');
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
