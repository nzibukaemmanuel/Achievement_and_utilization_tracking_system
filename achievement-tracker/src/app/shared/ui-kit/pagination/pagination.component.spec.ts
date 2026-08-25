import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PaginationComponent } from './pagination.component';

describe('PaginationComponent', () => {
  const create = (
    overrides: {
      currentPage?: number;
      totalPages?: number;
      pageRangeEnd?: number;
      totalItems?: number;
      pageSize?: number;
      pageNumbers?: (number | '...')[];
    } = {},
  ) => {
    const fixture = TestBed.createComponent(PaginationComponent);
    fixture.componentRef.setInput('currentPage', overrides.currentPage ?? 1);
    fixture.componentRef.setInput('totalPages', overrides.totalPages ?? 5);
    fixture.componentRef.setInput('pageRangeEnd', overrides.pageRangeEnd ?? 20);
    fixture.componentRef.setInput('totalItems', overrides.totalItems ?? 100);
    fixture.componentRef.setInput('pageSize', overrides.pageSize ?? 20);
    fixture.componentRef.setInput('pageNumbers', overrides.pageNumbers ?? [1, 2, 3, 4, 5]);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [PaginationComponent],
      providers: [provideRouter([])],
    });
  });

  afterEach(() => vi.clearAllMocks());

  it('renders the pagination container when totalItems exceeds pageSize', () => {
    const fixture = create({ totalItems: 100, pageSize: 20 });
    const container = fixture.nativeElement.querySelector('div');
    expect(container).toBeTruthy();
  });

  it('does not render pagination when totalItems does not exceed the smallest page-size option', () => {
    const fixture = create({ totalItems: 10, pageSize: 10 });
    const container = fixture.nativeElement.querySelector('div');
    expect(container).toBeNull();
  });

  it('does not render pagination when there are no items', () => {
    const fixture = create({ totalItems: 0, pageSize: 20 });
    const container = fixture.nativeElement.querySelector('div');
    expect(container).toBeNull();
  });

  it('keeps rendering the page-size dropdown after a larger page size is chosen, as long as totalItems exceeds the smallest option', () => {
    const fixture = create({ totalItems: 15, pageSize: 100 });
    const dropdown = fixture.nativeElement.querySelector('button[aria-haspopup="listbox"]');
    expect(dropdown).toBeTruthy();
  });

  const findButtonByText = (fixture: ReturnType<typeof create>, text: string): HTMLButtonElement =>
    Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.trim() === text) as HTMLButtonElement;

  it('prev button is disabled on the first page', () => {
    const fixture = create({ currentPage: 1, totalPages: 5 });
    const prevBtn = findButtonByText(fixture, 'Previous');
    expect(prevBtn.disabled).toBe(true);
  });

  it('prev button is enabled on pages after the first', () => {
    const fixture = create({ currentPage: 2, totalPages: 5 });
    const prevBtn = findButtonByText(fixture, 'Previous');
    expect(prevBtn.disabled).toBe(false);
  });

  it('next button is disabled on the last page', () => {
    const fixture = create({ currentPage: 5, totalPages: 5 });
    const nextBtn = findButtonByText(fixture, 'Next');
    expect(nextBtn.disabled).toBe(true);
  });

  it('next button is enabled before the last page', () => {
    const fixture = create({ currentPage: 1, totalPages: 5 });
    const nextBtn = findButtonByText(fixture, 'Next');
    expect(nextBtn.disabled).toBe(false);
  });

  it('emits pageClicked with the page number when a page button is clicked', () => {
    const fixture = create({ pageNumbers: [1, 2, 3] });
    const emitted: number[] = [];
    fixture.componentInstance.pageClicked.subscribe((p) => emitted.push(p));

    const pageButtons = fixture.nativeElement.querySelectorAll(
      'button[aria-label^="Page"]',
    ) as NodeListOf<HTMLButtonElement>;

    expect(pageButtons.length).toBeGreaterThan(0);
    pageButtons[1].click();
    fixture.detectChanges();

    expect(emitted).toHaveLength(1);
    expect(emitted[0]).toBe(2);
  });

  it('renders the correct number of page buttons', () => {
    const fixture = create({ pageNumbers: [1, 2, 3, 4, 5] });
    const pageButtons = fixture.nativeElement.querySelectorAll(
      'button[aria-label^="Page"]',
    ) as NodeListOf<HTMLButtonElement>;
    expect(pageButtons.length).toBe(5);
  });

  it('marks the current page button with aria-current="page"', () => {
    const fixture = create({ currentPage: 2, pageNumbers: [1, 2, 3] });
    const current = fixture.nativeElement.querySelector(
      'button[aria-current="page"]',
    ) as HTMLButtonElement | null;
    expect(current).toBeTruthy();
    expect(current?.getAttribute('aria-label')).toBe('Page 2');
  });

  it('renders the page-size dropdown with the current page size selected', () => {
    const fixture = create({ pageSize: 20 });
    const dropdown = fixture.nativeElement.querySelector('button[aria-haspopup="listbox"]');
    expect(dropdown).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('20 per page');
  });

  it('opens the page-size dropdown and shows its options when the trigger is clicked', () => {
    const fixture = create({ pageSize: 10 });
    const trigger = fixture.nativeElement.querySelector(
      'button[aria-haspopup="listbox"]',
    ) as HTMLButtonElement;

    expect(fixture.nativeElement.querySelector('[role="listbox"]')).toBeNull();
    trigger.click();
    fixture.detectChanges();

    const menu = fixture.nativeElement.querySelector('[role="listbox"]');
    expect(menu).toBeTruthy();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const options = menu.querySelectorAll('button[role="option"]') as NodeListOf<HTMLButtonElement>;
    expect(Array.from(options).map((o) => o.textContent?.trim())).toEqual([
      '10 per page',
      '25 per page',
      '50 per page',
      '100 per page',
    ]);
  });

  it('emits pageSizeChanged and closes the dropdown when an option is selected', () => {
    const fixture = create({ pageSize: 10 });
    const emitted: number[] = [];
    fixture.componentInstance.pageSizeChanged.subscribe((size) => emitted.push(size));

    const trigger = fixture.nativeElement.querySelector(
      'button[aria-haspopup="listbox"]',
    ) as HTMLButtonElement;
    trigger.click();
    fixture.detectChanges();

    const options = fixture.nativeElement.querySelectorAll(
      'button[role="option"]',
    ) as NodeListOf<HTMLButtonElement>;
    options[1].click();
    fixture.detectChanges();

    expect(emitted).toEqual([25]);
    expect(fixture.nativeElement.querySelector('[role="listbox"]')).toBeNull();
  });

  it('clicking the leading ellipsis jumps back by 3 pages', () => {
    const fixture = create({
      currentPage: 10,
      totalPages: 20,
      pageNumbers: [1, '...', 9, 10, 11, '...', 20],
    });
    const emitted: number[] = [];
    fixture.componentInstance.pageClicked.subscribe((p) => emitted.push(p));

    const ellipsisButtons = fixture.nativeElement.querySelectorAll(
      'button[aria-label="Jump pages"]',
    ) as NodeListOf<HTMLButtonElement>;
    expect(ellipsisButtons.length).toBe(2);
    ellipsisButtons[0].click();
    fixture.detectChanges();

    expect(emitted).toEqual([7]);
  });

  it('clicking the trailing ellipsis jumps forward by 3 pages', () => {
    const fixture = create({
      currentPage: 10,
      totalPages: 20,
      pageNumbers: [1, '...', 9, 10, 11, '...', 20],
    });
    const emitted: number[] = [];
    fixture.componentInstance.pageClicked.subscribe((p) => emitted.push(p));

    const ellipsisButtons = fixture.nativeElement.querySelectorAll(
      'button[aria-label="Jump pages"]',
    ) as NodeListOf<HTMLButtonElement>;
    ellipsisButtons[1].click();
    fixture.detectChanges();

    expect(emitted).toEqual([13]);
  });
});
