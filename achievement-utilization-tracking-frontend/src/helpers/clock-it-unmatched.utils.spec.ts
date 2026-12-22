import type { ClockItUnmatchedEntry } from '@core/types/resource.types';
import {
  UNMATCHED_EMPTY_VALUE,
  UNMATCHED_YEAR_SPAN,
  mapUnmatchedEntry,
  toFilterNumber,
  unmatchedMonthOptions,
  unmatchedReasonLabel,
  unmatchedYearOptions,
} from './clock-it-unmatched.utils';

const makeEntry = (overrides: Partial<ClockItUnmatchedEntry> = {}): ClockItUnmatchedEntry => ({
  id: 'u-1',
  clockitEmployeeId: '4021',
  clockitProjectId: '88',
  project: { id: 'p-1', name: 'Acme App' },
  periodMonth: 3,
  periodYear: 2026,
  reason: 'EMPLOYEE_NOT_FOUND',
  createdAt: '2026-12-02T10:15:30',
  ...overrides,
});

describe('unmatchedReasonLabel', () => {
  it('labels EMPLOYEE_NOT_FOUND as "Employee not in AUTS"', () => {
    expect(unmatchedReasonLabel('EMPLOYEE_NOT_FOUND')).toBe('Employee not in AUTS');
  });

  it('labels PROJECT_NOT_FOUND as "Project not in AUTS"', () => {
    expect(unmatchedReasonLabel('PROJECT_NOT_FOUND')).toBe('Project not in AUTS');
  });

  it('shows a reason it does not know as it came', () => {
    expect(unmatchedReasonLabel('SOMETHING_NEW')).toBe('SOMETHING_NEW');
  });
});

describe('mapUnmatchedEntry', () => {
  it('maps the Clock-IT IDs, the AUTS project and the period', () => {
    expect(mapUnmatchedEntry(makeEntry())).toMatchObject({
      id: 'u-1',
      clockitEmployeeId: '4021',
      clockitProjectId: '88',
      projectName: 'Acme App',
      period: 'March-2026',
      reasonLabel: 'Employee not in AUTS',
    });
  });

  it('shows a dash for the AUTS project when the project was not found', () => {
    const row = mapUnmatchedEntry(makeEntry({ project: null, reason: 'PROJECT_NOT_FOUND' }));
    expect(row.projectName).toBe(UNMATCHED_EMPTY_VALUE);
    expect(row.reasonLabel).toBe('Project not in AUTS');
  });

  it('shows a dash for the AUTS project when its name is empty', () => {
    expect(mapUnmatchedEntry(makeEntry({ project: { id: 'p-2', name: '' } })).projectName).toBe(
      '—',
    );
  });

  it('formats the creation date', () => {
    expect(mapUnmatchedEntry(makeEntry({ createdAt: '2026-12-02T10:15:30' })).createdAt).toBe(
      '2 Dec 2026',
    );
  });

  it('shows a dash when there is no creation date', () => {
    expect(mapUnmatchedEntry(makeEntry({ createdAt: null })).createdAt).toBe('—');
  });

  it('shows a dash when the creation date cannot be read', () => {
    expect(mapUnmatchedEntry(makeEntry({ createdAt: 'not a date' })).createdAt).toBe('—');
  });

  it('falls back to the month number for a month outside 1 to 12', () => {
    expect(mapUnmatchedEntry(makeEntry({ periodMonth: 13 })).period).toBe('13-2026');
  });
});

describe('unmatchedYearOptions', () => {
  it('lists the current year and the ones before it, newest first', () => {
    const options = unmatchedYearOptions(new Date(2026, 5, 1));
    expect(options).toHaveLength(UNMATCHED_YEAR_SPAN);
    expect(options[0]).toEqual({ value: '2026', label: '2026' });
    expect(options.at(-1)).toEqual({ value: '2022', label: '2022' });
  });
});

describe('unmatchedMonthOptions', () => {
  it('lists the twelve months with their number as the value', () => {
    const options = unmatchedMonthOptions();
    expect(options).toHaveLength(12);
    expect(options[0]).toEqual({ value: '1', label: 'January' });
    expect(options[11]).toEqual({ value: '12', label: 'December' });
  });
});

describe('toFilterNumber', () => {
  it('returns the number a filter value stands for', () => {
    expect(toFilterNumber('2026')).toBe(2026);
    expect(toFilterNumber('3')).toBe(3);
  });

  it('returns null when nothing is picked', () => {
    expect(toFilterNumber('')).toBeNull();
    expect(toFilterNumber(null)).toBeNull();
    expect(toFilterNumber(undefined)).toBeNull();
  });

  it('returns null for a value that is not a whole number', () => {
    expect(toFilterNumber('abc')).toBeNull();
    expect(toFilterNumber('1.5')).toBeNull();
  });
});
