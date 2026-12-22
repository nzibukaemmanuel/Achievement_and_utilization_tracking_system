import {
  ALL_SKIPS_TAB,
  BONUS_SKIP_REASONS,
  SKIP_BILLABILITY_FILTERS,
  SKIP_BILLABILITY_OPTIONS,
  buildSkipTabs,
  canResyncBonusSkip,
  clockItRangeForSkip,
  clockItRangeForSkips,
  filterBonusSkipGroups,
  filterBonusSkipGroupsByTab,
  formatSkipCounts,
  formatSkipDates,
  groupBonusSkips,
} from './bonus-skips.utils';
import type { BonusComputeSkip, BonusSkipReason } from '@core/types/bonus-calculator.types';

const skip = (overrides: Partial<BonusComputeSkip> = {}): BonusComputeSkip => ({
  id: 's-1',
  employee: { id: 'e-1', fullName: 'Afenyo Markin' },
  project: { id: 'p-1', name: 'PMS' },
  periodMonth: 6,
  periodYear: 2026,
  reason: 'BILLABILITY_NOT_SET',
  detail: null,
  ...overrides,
});

describe('groupBonusSkips', () => {
  it('returns no groups for no skips', () => {
    expect(groupBonusSkips([])).toEqual([]);
  });

  it('combines the months of the same employee, project and reason', () => {
    const groups = groupBonusSkips([
      skip({ id: 's-1', periodMonth: 6 }),
      skip({ id: 's-2', periodMonth: 7 }),
      skip({ id: 's-3', periodMonth: 8 }),
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0].months).toEqual(['06/2026', '07/2026', '08/2026']);
    expect(groups[0].info).toBe(BONUS_SKIP_REASONS.BILLABILITY_NOT_SET);
  });

  it('keeps different employees, projects and reasons apart', () => {
    const groups = groupBonusSkips([
      skip(),
      skip({ id: 's-2', employee: { id: 'e-2', fullName: 'Bismark Kadogbe' } }),
      skip({ id: 's-3', project: { id: 'p-2', name: 'Alpha' } }),
      skip({ id: 's-4', reason: 'NO_SENIORITY_LEVEL' }),
    ]);
    expect(groups).toHaveLength(4);
  });

  it('has no months for a whole-project skip', () => {
    const [group] = groupBonusSkips([
      skip({ reason: 'NO_TARGET_ACHIEVEMENT', periodMonth: null, periodYear: null }),
    ]);
    expect(group.months).toEqual([]);
  });

  it('labels the detail by reason and ignores it for reasons without one', () => {
    const [position] = groupBonusSkips([
      skip({ reason: 'POSITION_NOT_ELIGIBLE', detail: 'Senior Principal' }),
    ]);
    const [level] = groupBonusSkips([skip({ reason: 'LEVEL_AMOUNT_MISSING', detail: 'Expert' })]);
    const [unknown] = groupBonusSkips([skip({ reason: 'BILLABILITY_UNKNOWN', detail: 'Maybe' })]);
    const [ignored] = groupBonusSkips([skip({ reason: 'NO_CLOCKIT_HOURS', detail: 'x' })]);
    expect(position.detail).toBe('Position: Senior Principal');
    expect(level.detail).toBe('Level: Expert');
    expect(unknown.detail).toBe('Received: Maybe');
    expect(ignored.detail).toBeNull();
  });

  it('describes the over 100% capacity reason and shows the total as the detail', () => {
    const [group] = groupBonusSkips([skip({ reason: 'CAPACITY_OVER_100', detail: '160%' })]);
    expect(group.info.label).toBe('Over 100% capacity');
    expect(group.info.hint).toBe(
      'This person is over 100% across projects this month. Fix the capacities in RMS, then recalculate.',
    );
    expect(group.detail).toBe('160%');
  });

  it('shows no detail for the over 100% capacity reason when the total is missing', () => {
    const [group] = groupBonusSkips([skip({ reason: 'CAPACITY_OVER_100', detail: null })]);
    expect(group.detail).toBeNull();
  });

  it('keeps the employee, project and month of an over 100% capacity row', () => {
    const [group] = groupBonusSkips([
      skip({ reason: 'CAPACITY_OVER_100', detail: '160%', periodMonth: 3, periodYear: 2026 }),
    ]);
    expect(group.employee).toBe('Afenyo Markin');
    expect(group.project).toBe('PMS');
    expect(group.months).toEqual(['03/2026']);
  });

  it('gives each group a unique id and the id of its project', () => {
    const groups = groupBonusSkips([
      skip({ id: 's-1', project: { id: 'p-1', name: 'PMS' } }),
      skip({ id: 's-2', project: { id: 'p-2', name: 'ARMS' } }),
    ]);

    expect(groups.map((g) => g.projectId)).toEqual(['p-1', 'p-2']);
    expect(new Set(groups.map((g) => g.id)).size).toBe(2);
  });

  it('lists the months oldest first, whatever order they arrive in', () => {
    const groups = groupBonusSkips([
      skip({ id: 's-1', periodMonth: 8, periodYear: 2026 }),
      skip({ id: 's-2', periodMonth: 6, periodYear: 2026 }),
      skip({ id: 's-3', periodMonth: 7, periodYear: 2026 }),
    ]);

    expect(groups[0].months).toEqual(['06/2026', '07/2026', '08/2026']);
  });

  it('sorts across a year change by year first', () => {
    const groups = groupBonusSkips([
      skip({ id: 's-1', periodMonth: 1, periodYear: 2027 }),
      skip({ id: 's-2', periodMonth: 12, periodYear: 2026 }),
    ]);

    expect(groups[0].months).toEqual(['12/2026', '01/2027']);
  });

  it('names a month once when the same month was skipped several times', () => {
    const groups = groupBonusSkips([
      skip({ id: 's-1', periodMonth: 8 }),
      skip({ id: 's-2', periodMonth: 7 }),
      skip({ id: 's-3', periodMonth: 6 }),
      skip({ id: 's-4', periodMonth: 8 }),
      skip({ id: 's-5', periodMonth: 7 }),
      skip({ id: 's-6', periodMonth: 6 }),
    ]);

    expect(groups).toHaveLength(1);
    expect(groups[0].months).toEqual(['06/2026', '07/2026', '08/2026']);
  });

  it('pads a single-digit month to two digits', () => {
    expect(groupBonusSkips([skip({ periodMonth: 3 })])[0].months).toEqual(['03/2026']);
  });

  it('splits the same reason when the detail differs', () => {
    const groups = groupBonusSkips([
      skip({ reason: 'BILLABILITY_UNKNOWN', detail: 'A' }),
      skip({ id: 's-2', reason: 'BILLABILITY_UNKNOWN', detail: 'B' }),
    ]);
    expect(groups).toHaveLength(2);
  });
});

describe('BONUS_SKIP_REASONS', () => {
  it('explains every reason with a label and a hint', () => {
    const reasons: BonusSkipReason[] = [
      'NO_TARGET_ACHIEVEMENT',
      'NO_CLOCKIT_HOURS',
      'NO_SENIORITY_LEVEL',
      'POSITION_NOT_ELIGIBLE',
      'BILLABILITY_NOT_SET',
      'BILLABILITY_UNKNOWN',
      'LEVEL_AMOUNT_MISSING',
    ];
    for (const reason of reasons) {
      expect(BONUS_SKIP_REASONS[reason].label).toBeTruthy();
      expect(BONUS_SKIP_REASONS[reason].hint).toBeTruthy();
    }
  });
});

describe('filterBonusSkipGroups', () => {
  const groups = groupBonusSkips([
    skip({ id: 's-1', reason: 'BILLABILITY_NOT_SET' }),
    skip({
      id: 's-2',
      employee: { id: 'e-2', fullName: 'Bismark Kadogbe' },
      reason: 'BILLABILITY_UNKNOWN',
      detail: 'Maybe',
    }),
    skip({
      id: 's-3',
      employee: { id: 'e-3', fullName: 'Koffi Andrew' },
      reason: 'POSITION_NOT_ELIGIBLE',
    }),
  ]);

  it('returns every group with no search and no filter', () => {
    expect(filterBonusSkipGroups(groups, '', '')).toHaveLength(3);
  });

  it('searches the employee name, ignoring case and surrounding spaces', () => {
    const result = filterBonusSkipGroups(groups, '  BISMARK ', '');
    expect(result.map((g) => g.employee)).toEqual(['Bismark Kadogbe']);
  });

  it('filters by billability not set', () => {
    const result = filterBonusSkipGroups(groups, '', SKIP_BILLABILITY_FILTERS.notSet);
    expect(result.map((g) => g.employee)).toEqual(['Afenyo Markin']);
  });

  it('filters by billability not recognised', () => {
    const result = filterBonusSkipGroups(groups, '', SKIP_BILLABILITY_FILTERS.unrecognised);
    expect(result.map((g) => g.employee)).toEqual(['Bismark Kadogbe']);
  });

  it('offers only the billability reasons as filters', () => {
    expect(SKIP_BILLABILITY_OPTIONS.map((o) => o.label)).toEqual(['Not Set', 'Not recognised']);
    expect(Object.values(SKIP_BILLABILITY_FILTERS)).toEqual([
      'BILLABILITY_NOT_SET',
      'BILLABILITY_UNKNOWN',
    ]);
  });

  it('leaves out the groups skipped for any other reason when a billability filter is on', () => {
    const notSet = filterBonusSkipGroups(groups, '', SKIP_BILLABILITY_FILTERS.notSet);
    const unrecognised = filterBonusSkipGroups(groups, '', SKIP_BILLABILITY_FILTERS.unrecognised);

    expect([...notSet, ...unrecognised].map((g) => g.employee)).not.toContain('Koffi Andrew');
  });

  it('combines the search and the filter', () => {
    expect(filterBonusSkipGroups(groups, 'koffi', SKIP_BILLABILITY_FILTERS.notSet)).toEqual([]);
  });
});

describe('canResyncBonusSkip', () => {
  it('offers a re-sync for a row skipped for having no Clock-IT hours', () => {
    expect(canResyncBonusSkip({ reason: 'NO_CLOCKIT_HOURS' })).toBe(true);
  });

  it('offers no re-sync for reasons a Clock-IT sync cannot fix', () => {
    expect(canResyncBonusSkip({ reason: 'NO_TARGET_ACHIEVEMENT' })).toBe(false);
    expect(canResyncBonusSkip({ reason: 'BILLABILITY_NOT_SET' })).toBe(false);
    expect(canResyncBonusSkip({ reason: 'LEVEL_AMOUNT_MISSING' })).toBe(false);
  });
});

describe('clockItRangeForSkip', () => {
  it('covers the first day of the earliest month to the last day of the latest', () => {
    expect(clockItRangeForSkip({ months: ['06/2026', '07/2026', '08/2026'] })).toEqual({
      from: '2026-06-01',
      to: '2026-08-31',
    });
  });

  it('covers the whole of a single month', () => {
    expect(clockItRangeForSkip({ months: ['09/2026'] })).toEqual({
      from: '2026-09-01',
      to: '2026-09-30',
    });
  });

  it('ends a leap-year February on the 29th', () => {
    expect(clockItRangeForSkip({ months: ['02/2028'] })?.to).toBe('2028-02-29');
  });

  it('runs across a year change', () => {
    expect(clockItRangeForSkip({ months: ['12/2026', '01/2027'] })).toEqual({
      from: '2026-12-01',
      to: '2027-01-31',
    });
  });

  it('has no range when the row names no month', () => {
    expect(clockItRangeForSkip({ months: [] })).toBeNull();
  });
});

describe('filterBonusSkipGroupsByTab', () => {
  const groups = groupBonusSkips([
    skip({ id: '1', reason: 'NO_CLOCKIT_HOURS' }),
    skip({ id: '2', employee: { id: 'e-2', fullName: 'B' }, reason: 'NO_SENIORITY_LEVEL' }),
  ]);

  it('keeps every group on the all tab', () => {
    expect(filterBonusSkipGroupsByTab(groups, ALL_SKIPS_TAB)).toHaveLength(2);
  });

  it('keeps only the groups of the tab reason', () => {
    const result = filterBonusSkipGroupsByTab(groups, 'NO_SENIORITY_LEVEL');
    expect(result.map((group) => group.reason)).toEqual(['NO_SENIORITY_LEVEL']);
  });

  it('returns nothing for a reason no group has', () => {
    expect(filterBonusSkipGroupsByTab(groups, 'LEVEL_AMOUNT_MISSING')).toEqual([]);
  });
});

describe('buildSkipTabs', () => {
  it('has only the all tab when nothing was skipped', () => {
    expect(buildSkipTabs([])).toEqual([{ value: ALL_SKIPS_TAB, label: 'All (0)', count: 0 }]);
  });

  it('adds one tab per reason that has rows, with its count', () => {
    const groups = groupBonusSkips([
      skip({ id: '1', reason: 'NO_CLOCKIT_HOURS' }),
      skip({ id: '2', employee: { id: 'e-2', fullName: 'B' }, reason: 'NO_CLOCKIT_HOURS' }),
      skip({ id: '3', reason: 'NO_SENIORITY_LEVEL' }),
    ]);

    expect(buildSkipTabs(groups).map((tab) => [tab.value, tab.count])).toEqual([
      [ALL_SKIPS_TAB, 3],
      ['NO_CLOCKIT_HOURS', 2],
      ['NO_SENIORITY_LEVEL', 1],
    ]);
  });

  it('puts the count in the label and leaves out reasons with no rows', () => {
    const tabs = buildSkipTabs(groupBonusSkips([skip({ reason: 'LEVEL_AMOUNT_MISSING' })]));

    expect(tabs.map((tab) => tab.label)).toEqual(['All (1)', 'No level amount (1)']);
  });
});

describe('clockItRangeForSkips', () => {
  it('spans from the earliest month of any row to the latest of any row', () => {
    expect(
      clockItRangeForSkips([{ months: ['07/2026', '08/2026'] }, { months: ['06/2026'] }]),
    ).toEqual({ from: '2026-06-01', to: '2026-08-31' });
  });

  it('orders months across a year change by year first', () => {
    expect(clockItRangeForSkips([{ months: ['01/2027'] }, { months: ['12/2026'] }])).toEqual({
      from: '2026-12-01',
      to: '2027-01-31',
    });
  });

  it('has no range when no row names a month', () => {
    expect(clockItRangeForSkips([{ months: [] }, { months: [] }])).toBeNull();
    expect(clockItRangeForSkips([])).toBeNull();
  });
});

describe('formatSkipDates', () => {
  it('runs from the first month to the last as MM/YYYY - MM/YYYY', () => {
    expect(formatSkipDates(['06/2026', '07/2026', '08/2026'])).toBe('06/2026 - 08/2026');
  });

  it('shows a single month on its own', () => {
    expect(formatSkipDates(['06/2026'])).toBe('06/2026');
  });

  it('runs across a year change', () => {
    expect(formatSkipDates(['12/2026', '01/2027'])).toBe('12/2026 - 01/2027');
  });

  it('spans the first and last month even when a month between them was not skipped', () => {
    expect(formatSkipDates(['06/2026', '08/2026'])).toBe('06/2026 - 08/2026');
  });

  it('has no dates when the row names no month', () => {
    expect(formatSkipDates([])).toBeNull();
  });
});

describe('formatSkipCounts', () => {
  it('shows both counts when grouping merged several months into one row', () => {
    expect(formatSkipCounts(209, 121)).toBe('209 skipped records (121 grouped rows)');
  });

  it('shows one count when nothing was grouped', () => {
    expect(formatSkipCounts(3, 3)).toBe('3 skipped records');
  });

  it('uses the singular for a single record', () => {
    expect(formatSkipCounts(1, 1)).toBe('1 skipped record');
  });

  it('uses the singular grouped row', () => {
    expect(formatSkipCounts(3, 1)).toBe('3 skipped records (1 grouped row)');
  });
});
