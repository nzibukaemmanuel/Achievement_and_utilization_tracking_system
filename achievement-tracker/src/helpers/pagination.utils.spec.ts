import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import {
  getPageButtonClasses,
  buildPageNumbers,
  usePagination,
  PAGE_SIZE,
} from './pagination.utils';

describe('PAGE_SIZE', () => {
  it('is 10', () => {
    expect(PAGE_SIZE).toBe(10);
  });
});

describe('getPageButtonClasses', () => {
  it('returns active classes when currentPage equals pageNumber', () => {
    expect(getPageButtonClasses(3, 3)).toContain('bg-brandDarkBlue-100');
  });

  it('returns active text class when page matches', () => {
    expect(getPageButtonClasses(1, 1)).toContain('text-brandDarkBlue');
  });

  it('returns inactive classes when pages differ', () => {
    const result = getPageButtonClasses(1, 3);
    expect(result).toContain('bg-brandBase-50');
    expect(result).toContain('text-brandDarkBlue-400');
  });

  it('returns hover class for inactive pages', () => {
    expect(getPageButtonClasses(2, 5)).toContain('hover:bg-brandGray-50');
  });

  it('works for page 1 active', () => {
    expect(getPageButtonClasses(1, 1)).toContain('bg-brandDarkBlue-100');
  });
});

describe('buildPageNumbers', () => {
  it('returns all pages when total is 7 or fewer', () => {
    expect(buildPageNumbers(5, 1)).toEqual([1, 2, 3, 4, 5]);
    expect(buildPageNumbers(7, 4)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('returns a single page for total of 1', () => {
    expect(buildPageNumbers(1, 1)).toEqual([1]);
  });

  it('includes ellipsis after 1 when currentPage > 3', () => {
    const pages = buildPageNumbers(10, 6);
    expect(pages[0]).toBe(1);
    expect(pages[1]).toBe('...');
  });

  it('does NOT include leading ellipsis when currentPage is 3 or less', () => {
    const pages = buildPageNumbers(10, 3);
    expect(pages[1]).not.toBe('...');
  });

  it('includes ellipsis before last when currentPage < totalPages - 2', () => {
    const pages = buildPageNumbers(10, 3);
    expect(pages.at(-2)).toBe('...');
    expect(pages.at(-1)).toBe(10);
  });

  it('does NOT include trailing ellipsis when at or near the last page', () => {
    const pages = buildPageNumbers(10, 9);
    expect(pages.at(-2)).not.toBe('...');
  });

  it('always includes first and last page', () => {
    const pages = buildPageNumbers(20, 10);
    expect(pages[0]).toBe(1);
    expect(pages.at(-1)).toBe(20);
  });

  it('shows neighbours of currentPage in the middle', () => {
    const pages = buildPageNumbers(20, 10);
    expect(pages).toContain(9);
    expect(pages).toContain(10);
    expect(pages).toContain(11);
  });

  it('handles page 1 on a large list correctly', () => {
    const pages = buildPageNumbers(15, 1);
    expect(pages[0]).toBe(1);
    expect(pages[1]).toBe(2);
    expect(pages.at(-1)).toBe(15);
  });

  it('handles the last page on a large list correctly', () => {
    const pages = buildPageNumbers(15, 15);
    expect(pages[0]).toBe(1);
    expect(pages.at(-1)).toBe(15);
    expect(pages.at(-2)).toBe(14);
  });

  it('handles exactly 8 pages at page 5', () => {
    const pages = buildPageNumbers(8, 5);
    expect(pages[0]).toBe(1);
    expect(pages.at(-1)).toBe(8);
    expect(pages).toContain(4);
    expect(pages).toContain(5);
    expect(pages).toContain(6);
  });
});

describe('usePagination', () => {
  const makeItems = (count: number) => Array.from({ length: count }, (_, i) => i + 1);

  const run = <T>(fn: () => T): T => TestBed.runInInjectionContext(fn);

  it('starts at page 1', () => {
    const src = run(() => signal(makeItems(25)));
    const p = run(() => usePagination(src));
    expect(p.currentPage()).toBe(1);
  });

  it('calculates total pages correctly', () => {
    const src = run(() => signal(makeItems(25)));
    const p = run(() => usePagination(src, 10));
    expect(p.totalPages()).toBe(3);
  });

  it('calculates total pages with exact multiple', () => {
    const src = run(() => signal(makeItems(20)));
    const p = run(() => usePagination(src, 10));
    expect(p.totalPages()).toBe(2);
  });

  it('returns at most pageSize items per page', () => {
    const src = run(() => signal(makeItems(25)));
    const p = run(() => usePagination(src, 10));
    expect(p.paginatedItems()).toHaveLength(10);
  });

  it('goTo navigates to a specific page', () => {
    const src = run(() => signal(makeItems(25)));
    const p = run(() => usePagination(src, 10));
    p.goTo(2);
    expect(p.currentPage()).toBe(2);
    expect(p.paginatedItems()[0]).toBe(11);
  });

  it('next() advances page', () => {
    const src = run(() => signal(makeItems(25)));
    const p = run(() => usePagination(src, 10));
    p.next();
    expect(p.currentPage()).toBe(2);
  });

  it('next() does not exceed last page', () => {
    const src = run(() => signal(makeItems(5)));
    const p = run(() => usePagination(src, 10));
    p.next();
    expect(p.currentPage()).toBe(1);
  });

  it('prev() decrements page', () => {
    const src = run(() => signal(makeItems(25)));
    const p = run(() => usePagination(src, 10));
    p.goTo(3);
    p.prev();
    expect(p.currentPage()).toBe(2);
  });

  it('prev() does not go below 1', () => {
    const src = run(() => signal(makeItems(25)));
    const p = run(() => usePagination(src, 10));
    p.prev();
    expect(p.currentPage()).toBe(1);
  });

  it('reset() returns to page 1', () => {
    const src = run(() => signal(makeItems(25)));
    const p = run(() => usePagination(src, 10));
    p.goTo(3);
    p.reset();
    expect(p.currentPage()).toBe(1);
  });

  it('pageRangeStart reflects first item number on current page', () => {
    const src = run(() => signal(makeItems(25)));
    const p = run(() => usePagination(src, 10));
    expect(p.pageRangeStart()).toBe(1);
    p.goTo(2);
    expect(p.pageRangeStart()).toBe(11);
    p.goTo(3);
    expect(p.pageRangeStart()).toBe(21);
  });

  it('pageRangeEnd reflects items on current page', () => {
    const src = run(() => signal(makeItems(25)));
    const p = run(() => usePagination(src, 10));
    expect(p.pageRangeEnd()).toBe(10);
    p.goTo(3);
    expect(p.pageRangeEnd()).toBe(25);
  });

  it('totalPages is at least 1 for an empty list', () => {
    const src = run(() => signal<number[]>([]));
    const p = run(() => usePagination(src, 10));
    expect(p.totalPages()).toBe(1);
  });

  it('pageNumbers is computed from totalPages and currentPage', () => {
    const src = run(() => signal(makeItems(5)));
    const p = run(() => usePagination(src, 10));
    expect(p.pageNumbers()).toEqual([1]);
  });

  it('uses PAGE_SIZE as default when pageSize is omitted', () => {
    const src = run(() => signal(makeItems(PAGE_SIZE + 1)));
    const p = run(() => usePagination(src));
    expect(p.totalPages()).toBe(2);
    expect(p.paginatedItems()).toHaveLength(PAGE_SIZE);
  });

  it('reacts to source signal changes', () => {
    const src = run(() => signal(makeItems(5)));
    const p = run(() => usePagination(src, 10));
    expect(p.totalPages()).toBe(1);
    src.set(makeItems(25));
    expect(p.totalPages()).toBe(3);
  });

  it('last page items are correct when not a full page', () => {
    const src = run(() => signal(makeItems(13)));
    const p = run(() => usePagination(src, 10));
    p.goTo(2);
    expect(p.paginatedItems()).toHaveLength(3);
    expect(p.paginatedItems()[0]).toBe(11);
    expect(p.paginatedItems()[2]).toBe(13);
  });
});
