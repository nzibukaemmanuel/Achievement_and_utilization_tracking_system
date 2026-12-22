import { Signal, computed, signal } from '@angular/core';

export const PAGE_SIZE = 10;
/** The "items per page" choices offered to users, and the largest page the app requests. */
export const PAGE_SIZE_OPTIONS: readonly number[] = [10, 25, 50, 100];
export const MAX_PAGE_SIZE = Math.max(...PAGE_SIZE_OPTIONS);
export const MIN_ITEMS_TO_PAGINATE = 6;

export function getPageButtonClasses(currentPage: number, pageNumber: number): string {
  return currentPage === pageNumber
    ? 'bg-brandDarkBlue-100 text-brandDarkBlue'
    : 'bg-brandBase-50 text-brandDarkBlue-400 hover:bg-brandGray-50';
}

export function buildPageNumbers(
  totalPageCount: number,
  currentPageNumber: number,
): (number | '...')[] {
  if (totalPageCount <= 7) return Array.from({ length: totalPageCount }, (_, i) => i + 1);
  const pages: (number | '...')[] = [1];
  if (currentPageNumber > 3) pages.push('...');
  for (
    let i = Math.max(2, currentPageNumber - 1);
    i <= Math.min(totalPageCount - 1, currentPageNumber + 1);
    i++
  ) {
    pages.push(i);
  }
  if (currentPageNumber < totalPageCount - 2) pages.push('...');
  pages.push(totalPageCount);
  return pages;
}

export function usePagination<T>(source: Signal<T[]>, initialPageSize = PAGE_SIZE) {
  const currentPage = signal(1);
  const pageSize = signal(initialPageSize);
  const totalPages = computed(() => Math.max(1, Math.ceil(source().length / pageSize())));
  const paginatedItems = computed(() => {
    const page = currentPage();
    const size = pageSize();
    const startIndex = (page - 1) * size;
    return source().slice(startIndex, startIndex + size);
  });
  const pageRangeStart = computed(() => (currentPage() - 1) * pageSize() + 1);
  const pageRangeEnd = computed(() => Math.min(currentPage() * pageSize(), source().length));
  const pageNumbers = computed(() => buildPageNumbers(totalPages(), currentPage()));

  return {
    currentPage: currentPage.asReadonly(),
    pageSize: pageSize.asReadonly(),
    totalPages,
    paginatedItems,
    pageRangeStart,
    pageRangeEnd,
    pageNumbers,
    goTo: (n: number) => currentPage.set(n),
    next: () => currentPage.update((p) => Math.min(p + 1, totalPages())),
    prev: () => currentPage.update((p) => Math.max(p - 1, 1)),
    reset: () => currentPage.set(1),
    setPageSize: (size: number) => {
      pageSize.set(size);
      currentPage.set(1);
    },
  };
}
