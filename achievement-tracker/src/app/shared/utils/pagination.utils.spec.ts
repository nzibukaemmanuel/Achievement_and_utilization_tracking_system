import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  getPageButtonClasses,
  buildPageNumbers,
  usePagination,
  PAGE_SIZE,
} from './pagination.utils';

describe('getPageButtonClasses', () => {
  it('returns active classes when currentPage equals pageNumber', () => {
    const classes = getPageButtonClasses(3, 3);
    expect(classes).toContain('bg-brandDarkBlue-100');
    expect(classes).toContain('text-brandDarkBlue');
  });

  it('returns inactive classes when currentPage does not equal pageNumber', () => {
    const classes = getPageButtonClasses(1, 3);
    expect(classes).toContain('bg-brandBase-50');
    expect(classes).toContain('text-brandDarkBlue-400');
  });
});

describe('buildPageNumbers', () => {
  it('returns all pages when totalPageCount <= 7', () => {
    expect(buildPageNumbers(5, 1)).toEqual([1, 2, 3, 4, 5]);
    expect(buildPageNumbers(7, 4)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('includes ellipsis when current page is far from start', () => {
    const pages = buildPageNumbers(10, 6);
    expect(pages[0]).toBe(1);
    expect(pages).toContain('...');
    expect(pages[pages.length - 1]).toBe(10);
  });

  it('includes ellipsis at end when current page is near start', () => {
    const pages = buildPageNumbers(10, 2);
    expect(pages[0]).toBe(1);
    expect(pages[pages.length - 1]).toBe(10);
    expect(pages).toContain('...');
  });

  it('includes ellipsis at both ends when current page is in the middle', () => {
    const pages = buildPageNumbers(20, 10);
    expect(pages[0]).toBe(1);
    expect(pages[pages.length - 1]).toBe(20);
    // Should have two ellipses
    expect(pages.filter((p) => p === '...')).toHaveLength(2);
  });

  it('always includes first and last page', () => {
    const pages = buildPageNumbers(15, 7);
    expect(pages[0]).toBe(1);
    expect(pages[pages.length - 1]).toBe(15);
  });
});

describe('usePagination', () => {
  const runInInjectionContext = <T>(fn: () => T): T => {
    return TestBed.runInInjectionContext(fn);
  };

  beforeEach(() => TestBed.configureTestingModule({}));
  afterEach(() => TestBed.resetTestingModule());

  const makeItems = (count: number) => Array.from({ length: count }, (_, i) => i + 1);

  it('starts on page 1', () => {
    const src = signal(makeItems(20));
    const pg = runInInjectionContext(() => usePagination(src));
    expect(pg.currentPage()).toBe(1);
  });

  it('calculates totalPages correctly', () => {
    const src = signal(makeItems(25));
    const pg = runInInjectionContext(() => usePagination(src, 10));
    expect(pg.totalPages()).toBe(3);
  });

  it('paginatedItems returns the first page slice', () => {
    const src = signal(makeItems(25));
    const pg = runInInjectionContext(() => usePagination(src, 10));
    expect(pg.paginatedItems()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('goTo changes the current page', () => {
    const src = signal(makeItems(25));
    const pg = runInInjectionContext(() => usePagination(src, 10));
    pg.goTo(2);
    expect(pg.currentPage()).toBe(2);
    expect(pg.paginatedItems()).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
  });

  it('next() advances the page', () => {
    const src = signal(makeItems(25));
    const pg = runInInjectionContext(() => usePagination(src, 10));
    pg.next();
    expect(pg.currentPage()).toBe(2);
  });

  it('next() does not go past totalPages', () => {
    const src = signal(makeItems(10));
    const pg = runInInjectionContext(() => usePagination(src, 10));
    pg.next();
    pg.next();
    expect(pg.currentPage()).toBe(1);
  });

  it('prev() moves back a page', () => {
    const src = signal(makeItems(25));
    const pg = runInInjectionContext(() => usePagination(src, 10));
    pg.goTo(3);
    pg.prev();
    expect(pg.currentPage()).toBe(2);
  });

  it('prev() does not go below page 1', () => {
    const src = signal(makeItems(25));
    const pg = runInInjectionContext(() => usePagination(src, 10));
    pg.prev();
    expect(pg.currentPage()).toBe(1);
  });

  it('reset() returns to page 1', () => {
    const src = signal(makeItems(25));
    const pg = runInInjectionContext(() => usePagination(src, 10));
    pg.goTo(3);
    pg.reset();
    expect(pg.currentPage()).toBe(1);
  });

  it('pageRangeEnd is capped at source length on the last page', () => {
    const src = signal(makeItems(23));
    const pg = runInInjectionContext(() => usePagination(src, 10));
    pg.goTo(3);
    expect(pg.pageRangeEnd()).toBe(23);
  });

  it('uses PAGE_SIZE as default when no pageSize provided', () => {
    const src = signal(makeItems(PAGE_SIZE + 1));
    const pg = runInInjectionContext(() => usePagination(src));
    expect(pg.totalPages()).toBe(2);
  });

  it('totalPages is at least 1 even for empty source', () => {
    const src = signal<number[]>([]);
    const pg = runInInjectionContext(() => usePagination(src));
    expect(pg.totalPages()).toBe(1);
  });
});
