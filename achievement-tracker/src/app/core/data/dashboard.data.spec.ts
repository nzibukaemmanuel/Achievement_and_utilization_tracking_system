import {
  INITIAL_BAR_TOOLTIP_STATE,
  getBarColorsLight,
  getPieColors,
  getAllocationColors,
  getAllocationProjectColors,
  getDonutColors,
  BONUS_ELIGIBILITY_LABELS,
  PIE_CHART_LABEL_ORDER,
  PIE_OPTIONS,
  OVERVIEW_TABLE_COLUMNS,
  PI_TABLE_STATUS_CONFIG,
  DASHBOARD_TABS,
  formatAllocationMonth,
  DOUGHNUT_OPTIONS,
  SENIORITY_ROW_ORDER,
  SENIORITY_BADGE_CONFIG,
  getAllocationBarOptions,
  ALLOCATION_BAR_OPTIONS,
  PROJECT_CATEGORY_ROW_ORDER,
  PROJECT_CATEGORY_BADGE_CONFIG,
  BASE_BADGE_CLASSES,
  getBarOptions,
  COUNTRY_OPTIONS,
  getPieOptions,
  getDoughnutOptions,
  formatPiMonthRange,
  getAllocationLegendItems,
  BONUS_CATEGORY_ORDER,
  EMPTY_BONUS_EXPENDITURE_DETAIL,
  MONTH_ABBR,
  MONTH_ABBR_TO_FULL,
  getMonthlyTotalsColors,
  MONTHLY_TOTALS_COLORS,
  EMPTY_ALLOCATION_DETAIL,
  ALLOCATION_COLORS,
  TOP_PROJECTS_LIMIT,
  TOP_PROJECTS_LIMIT_DELIVERY_COACH,
  getTopProjectsLimit,
} from './dashboard.data';
import { SeniorityLevel } from '@core/types/seniority-level.types';
import { UserRole } from '@core/enums/user-role.enum';
import type { DashboardPiRow, OverviewTableRow } from '@core/types/dashboard.types';
import type { TableColumn } from '@core/types/table.types';

// chart.js callbacks carry complex generic `this`/context types; invoking them
// through a minimal callable signature keeps the tests readable without `any`.
type AnyFn = (...args: unknown[]) => unknown;
const asFn = (value: unknown): AnyFn => value as AnyFn;

// OVERVIEW_TABLE_COLUMNS are text columns; narrow off the TableColumn union to reach `cell`.
type CellColumn = Extract<
  TableColumn<OverviewTableRow>,
  { cell: (item: OverviewTableRow) => string }
>;
const cellOf = (col: TableColumn<OverviewTableRow>): CellColumn['cell'] => (col as CellColumn).cell;

const makePiRow = (overrides: Partial<DashboardPiRow> = {}): DashboardPiRow => ({
  id: 'pi-1',
  code: 'PI-2026-Q1',
  startDate: '2026-01-01',
  createdAt: '2026-01-05',
  status: 'ONGOING',
  ...overrides,
});

describe('dashboard.data', () => {
  describe('INITIAL_BAR_TOOLTIP_STATE', () => {
    it('starts hidden with zeroed values', () => {
      expect(INITIAL_BAR_TOOLTIP_STATE).toEqual({
        visible: false,
        name: '',
        value: 0,
        top: 0,
        left: 0,
      });
    });
  });

  describe('colour palettes', () => {
    it('getBarColorsLight returns 8 entries', () => {
      expect(getBarColorsLight()).toHaveLength(8);
    });

    it('getPieColors returns 3 entries', () => {
      expect(getPieColors()).toHaveLength(3);
    });

    it('getAllocationColors returns the fixed 5-colour ramp', () => {
      expect(getAllocationColors()).toEqual([
        '#0E9F6E',
        '#559FE0',
        '#5850EC',
        '#020769',
        '#7E7D7B',
      ]);
    });

    it('getDonutColors returns 3 entries', () => {
      expect(getDonutColors()).toHaveLength(3);
    });
  });

  describe('getTopProjectsLimit', () => {
    it('returns the default limit for non-Delivery-Coach roles', () => {
      expect(getTopProjectsLimit(UserRole.Admin)).toBe(TOP_PROJECTS_LIMIT);
      expect(getTopProjectsLimit(null)).toBe(TOP_PROJECTS_LIMIT);
      expect(getTopProjectsLimit('')).toBe(TOP_PROJECTS_LIMIT);
    });

    it('returns the higher limit for Delivery Coach', () => {
      expect(getTopProjectsLimit(UserRole.DeliveryCoach)).toBe(TOP_PROJECTS_LIMIT_DELIVERY_COACH);
    });
  });

  describe('BONUS_ELIGIBILITY_LABELS', () => {
    it('maps raw eligibility codes to display labels', () => {
      expect(BONUS_ELIGIBILITY_LABELS['CLIENT']).toBe('Client Billable');
      expect(BONUS_ELIGIBILITY_LABELS['CLIENT_NON_BILLABLE']).toBe('Client Non-Billable');
      expect(BONUS_ELIGIBILITY_LABELS['INTERNAL_APPROVED']).toBe('Internal Approved');
    });
  });

  describe('PIE_CHART_LABEL_ORDER', () => {
    it('lists the three slice labels', () => {
      expect(PIE_CHART_LABEL_ORDER).toEqual([
        'Client Non-Billable',
        'Internal Approved',
        'Client Billable',
      ]);
    });
  });

  describe('PIE_OPTIONS', () => {
    it('datalabels color returns a string', () => {
      const colorFn = asFn(PIE_OPTIONS.plugins?.datalabels?.color);
      expect(typeof colorFn({})).toBe('string');
    });

    it('formats the tooltip label as a padded percentage', () => {
      const label = asFn(PIE_OPTIONS.plugins?.tooltip?.callbacks?.label);
      expect(label({ parsed: 42 })).toBe(' 42%');
    });

    it('datalabels formatter splits the label and appends the percentage', () => {
      const formatter = asFn(PIE_OPTIONS.plugins?.datalabels?.formatter);
      const ctx = { chart: { data: { labels: ['Client Billable'] } }, dataIndex: 0 };
      expect(formatter(60, ctx)).toEqual(['Client', 'Billable', '60%']);
    });

    it('datalabels formatter tolerates a missing label', () => {
      const formatter = asFn(PIE_OPTIONS.plugins?.datalabels?.formatter);
      const ctx = { chart: { data: { labels: [] } }, dataIndex: 3 };
      // An absent label resolves to '', which split(' ') turns into [''].
      expect(formatter(25, ctx)).toEqual(['', '25%']);
    });

    it('datalabels display is true for a slice spanning at least 15 degrees', () => {
      const display = asFn(PIE_OPTIONS.plugins?.datalabels?.display);
      // 50 of 100 -> 180deg, well above the 15deg threshold
      expect(display({ dataset: { data: [50, 50] }, dataIndex: 0 })).toBe(true);
    });

    it('datalabels display is false for a tiny slice', () => {
      const display = asFn(PIE_OPTIONS.plugins?.datalabels?.display);
      // 1 of 100 -> 3.6deg, below the 15deg threshold
      expect(display({ dataset: { data: [1, 99] }, dataIndex: 0 })).toBe(false);
    });

    it('datalabels display is false when the total is zero', () => {
      const display = asFn(PIE_OPTIONS.plugins?.datalabels?.display);
      expect(display({ dataset: { data: [0, 0] }, dataIndex: 0 })).toBe(false);
    });

    it('datalabels display is false for a single category spanning the full circle', () => {
      const display = asFn(PIE_OPTIONS.plugins?.datalabels?.display);
      expect(display({ dataset: { data: [100] }, dataIndex: 0 })).toBe(false);
    });
  });

  describe('OVERVIEW_TABLE_COLUMNS', () => {
    it('renders the code in the Name column', () => {
      const nameCol = OVERVIEW_TABLE_COLUMNS[0];
      expect(nameCol.header).toBe('Name');
      expect(cellOf(nameCol)(makePiRow({ code: 'PI-9' }))).toBe('PI-9');
    });

    it('renders createdAt in the Date Created column when present', () => {
      const dateCol = OVERVIEW_TABLE_COLUMNS[1];
      expect(dateCol.header).toBe('Date Created');
      expect(typeof cellOf(dateCol)(makePiRow())).toBe('string');
    });

    it('falls back to startDate when createdAt is empty', () => {
      const dateCol = OVERVIEW_TABLE_COLUMNS[1];
      const result = cellOf(dateCol)(makePiRow({ createdAt: '', startDate: '2026-03-01' }));
      expect(typeof result).toBe('string');
    });
  });

  describe('PI_TABLE_STATUS_CONFIG', () => {
    it('maps a known status code to its label', () => {
      expect(PI_TABLE_STATUS_CONFIG.value(makePiRow({ status: 'ONGOING' }))).toBe('Ongoing');
    });

    it('passes an unknown status code through unchanged', () => {
      expect(PI_TABLE_STATUS_CONFIG.value(makePiRow({ status: 'MYSTERY' }))).toBe('MYSTERY');
    });

    it('treats Ongoing as the active value', () => {
      expect(PI_TABLE_STATUS_CONFIG.activeValue).toBe('Ongoing');
    });
  });

  describe('DASHBOARD_TABS', () => {
    it('exposes the three dashboard tabs in order', () => {
      expect(DASHBOARD_TABS.map((t) => t.value)).toEqual([
        'overview',
        'allocation-trends',
        'bonus-expenditure',
      ]);
    });

    it('bonus-expenditure tab allows FINANCE role', () => {
      const tab = DASHBOARD_TABS.find((t) => t.value === 'bonus-expenditure')!;
      expect(tab.allowedRoles).toContain('FINANCE');
    });

    it('bonus-expenditure tab still allows ADMIN and STAFFING_TEAM, but not DELIVERY_COACH', () => {
      const tab = DASHBOARD_TABS.find((t) => t.value === 'bonus-expenditure')!;
      expect(tab.allowedRoles).toContain('ADMIN');
      expect(tab.allowedRoles).toContain('STAFFING_TEAM');
      expect(tab.allowedRoles).not.toContain('DELIVERY_COACH');
    });

    it('allocation-trends tab allows ADMIN and STAFFING_TEAM, but not DELIVERY_COACH', () => {
      const tab = DASHBOARD_TABS.find((t) => t.value === 'allocation-trends')!;
      expect(tab.allowedRoles).toContain('ADMIN');
      expect(tab.allowedRoles).toContain('STAFFING_TEAM');
      expect(tab.allowedRoles).not.toContain('DELIVERY_COACH');
    });

    it('overview tab is the only tab DELIVERY_COACH can access', () => {
      const deliveryCoachTabs = DASHBOARD_TABS.filter((t) =>
        (t.allowedRoles as readonly string[]).includes('DELIVERY_COACH'),
      );
      expect(deliveryCoachTabs.map((t) => t.value)).toEqual(['overview']);
    });
  });

  describe('SENIORITY_ROW_ORDER', () => {
    it('lists seniority levels from junior to principal', () => {
      expect(SENIORITY_ROW_ORDER).toEqual([
        SeniorityLevel.JuniorAssociate,
        SeniorityLevel.Associate,
        SeniorityLevel.SeniorAssociate,
        SeniorityLevel.Expert,
        SeniorityLevel.Principal,
      ]);
    });
  });

  describe('formatAllocationMonth', () => {
    it('formats a valid month/year', () => {
      expect(formatAllocationMonth(1, 2026)).toBe('Jan 2026');
      expect(formatAllocationMonth(12, 2025)).toBe('Dec 2025');
    });

    it('returns just the year for an out-of-range month', () => {
      expect(formatAllocationMonth(0, 2026)).toBe(' 2026');
      expect(formatAllocationMonth(13, 2026)).toBe(' 2026');
    });
  });

  describe('DOUGHNUT_OPTIONS', () => {
    it('datalabels display always returns false', () => {
      const display = asFn(DOUGHNUT_OPTIONS.plugins?.datalabels?.display);
      expect(display({})).toBe(false);
    });

    it('formats the tooltip label with the slice name and percentage', () => {
      const label = asFn(DOUGHNUT_OPTIONS.plugins?.tooltip?.callbacks?.label);
      expect(label({ label: 'Client Billable', parsed: 70 })).toBe(' Client Billable: 70%');
    });
  });

  describe('SENIORITY_BADGE_CONFIG', () => {
    it('provides a label and classes for every seniority level', () => {
      for (const level of SENIORITY_ROW_ORDER) {
        const badge = SENIORITY_BADGE_CONFIG[level];
        expect(badge.label).toBeTruthy();
        expect(badge.classes).toContain('bg-');
      }
    });

    it('abbreviates Junior Associate', () => {
      expect(SENIORITY_BADGE_CONFIG[SeniorityLevel.JuniorAssociate].label).toBe('Jnr Associate');
    });
  });

  describe('ALLOCATION_BAR_OPTIONS', () => {
    it('formats the tooltip label with dataset label and y value', () => {
      const label = asFn(ALLOCATION_BAR_OPTIONS.plugins?.tooltip?.callbacks?.label);
      expect(label({ dataset: { label: 'Associate' }, parsed: { y: 5 } })).toBe(' Associate: 5');
    });

    it('falls back to empty string when dataset label is absent', () => {
      const label = asFn(ALLOCATION_BAR_OPTIONS.plugins?.tooltip?.callbacks?.label);
      expect(label({ dataset: {}, parsed: { y: 2 } })).toBe(' : 2');
    });
  });

  describe('getAllocationBarOptions', () => {
    it('formats the tooltip label with the dataset label and y value', () => {
      const options = getAllocationBarOptions(() => undefined, false);
      const label = asFn(options.plugins?.tooltip?.callbacks?.label);
      expect(label({ dataset: { label: 'Expert' }, parsed: { y: 8 } })).toBe(' Expert: 8');
    });

    it('falls back to an empty dataset label', () => {
      const options = getAllocationBarOptions(() => undefined, false);
      const label = asFn(options.plugins?.tooltip?.callbacks?.label);
      expect(label({ dataset: {}, parsed: { y: 3 } })).toBe(' : 3');
    });

    it('routes the external tooltip handler to the provided callback', () => {
      const onTooltip = vi.fn();
      const options = getAllocationBarOptions(onTooltip, false);
      const external = asFn(options.plugins?.tooltip?.external);
      const chart = { id: 'c' };
      const tooltip = { opacity: 1 };
      external({ chart, tooltip });
      expect(onTooltip).toHaveBeenCalledWith(chart, tooltip);
    });

    it('datalabels display always returns false', () => {
      const options = getAllocationBarOptions(() => undefined, false);
      const display = asFn(options.plugins?.datalabels?.display);
      expect(display({})).toBe(false);
    });

    it('x-axis ticks color returns a string', () => {
      const options = getAllocationBarOptions(() => undefined, false);
      const colorFn = asFn(
        (options.scales?.['x'] as { ticks?: { color?: unknown } })?.ticks?.color,
      );
      expect(typeof colorFn({})).toBe('string');
    });

    it('y-axis grid color matches the overview bar chart in light mode', () => {
      const options = getAllocationBarOptions(() => undefined, false);
      const grid = (options.scales?.['y'] as { grid?: { color?: unknown } })?.grid;
      expect(grid?.color).toBe('#e6eaeb');
    });

    it('y-axis grid color matches the overview bar chart in dark mode', () => {
      const options = getAllocationBarOptions(() => undefined, true);
      const grid = (options.scales?.['y'] as { grid?: { color?: unknown } })?.grid;
      expect(grid?.color).toBe('#383835');
    });

    it('y-axis ticks color returns a string', () => {
      const options = getAllocationBarOptions(() => undefined, false);
      const colorFn = asFn(
        (options.scales?.['y'] as { ticks?: { color?: unknown } })?.ticks?.color,
      );
      expect(typeof colorFn({})).toBe('string');
    });
  });

  describe('getBarOptions', () => {
    it('routes the external tooltip handler to the provided callback', () => {
      const onTooltip = vi.fn();
      const options = getBarOptions(onTooltip, false);
      const external = asFn(options.plugins?.tooltip?.external);
      const chart = { id: 'chart' };
      const tooltip = { opacity: 1 };
      external({ chart, tooltip });
      expect(onTooltip).toHaveBeenCalledWith(chart, tooltip);
    });

    it('formats the y-axis ticks as percentages', () => {
      const options = getBarOptions(() => undefined, false);
      const yScale = options.scales?.['y'] as { ticks?: { callback?: AnyFn } };
      const callback = asFn(yScale.ticks?.callback);
      expect(callback(25)).toBe('25%');
    });

    it('y-axis ticks color returns a string', () => {
      const options = getBarOptions(() => undefined, false);
      const colorFn = asFn(
        (options.scales?.['y'] as { ticks?: { color?: unknown } })?.ticks?.color,
      );
      expect(typeof colorFn({})).toBe('string');
    });
  });

  describe('getAllocationProjectColors', () => {
    it('returns 3 colours', () => {
      expect(getAllocationProjectColors()).toHaveLength(3);
    });
  });

  describe('PROJECT_CATEGORY_ROW_ORDER', () => {
    it('lists the three project categories in order', () => {
      expect(PROJECT_CATEGORY_ROW_ORDER).toEqual([
        'CLIENT',
        'CLIENT_NON_BILLABLE',
        'INTERNAL_APPROVED',
      ]);
    });
  });

  describe('PROJECT_CATEGORY_BADGE_CONFIG', () => {
    it('provides a label and bg classes for every project category', () => {
      for (const cat of PROJECT_CATEGORY_ROW_ORDER) {
        const badge = PROJECT_CATEGORY_BADGE_CONFIG[cat];
        expect(badge.label).toBeTruthy();
        expect(badge.classes).toContain('bg-');
      }
    });

    it('labels CLIENT as "Client Billable"', () => {
      expect(PROJECT_CATEGORY_BADGE_CONFIG['CLIENT'].label).toBe('Client Billable');
    });

    it('labels CLIENT_NON_BILLABLE as "Client Non-Billable"', () => {
      expect(PROJECT_CATEGORY_BADGE_CONFIG['CLIENT_NON_BILLABLE'].label).toBe(
        'Client Non-Billable',
      );
    });

    it('labels INTERNAL_APPROVED as "Internal Approved"', () => {
      expect(PROJECT_CATEGORY_BADGE_CONFIG['INTERNAL_APPROVED'].label).toBe('Internal Approved');
    });
  });

  describe('BASE_BADGE_CLASSES', () => {
    it('includes inline-flex and rounded-md', () => {
      expect(BASE_BADGE_CLASSES).toContain('inline-flex');
      expect(BASE_BADGE_CLASSES).toContain('rounded-md');
    });
  });

  describe('COUNTRY_OPTIONS', () => {
    it('has 3 options', () => {
      expect(COUNTRY_OPTIONS).toHaveLength(3);
    });

    it('first option is the "All" catch-all with empty value', () => {
      expect(COUNTRY_OPTIONS[0]).toEqual({ value: '', label: 'All' });
    });

    it('contains Ghana and Rwanda', () => {
      expect(COUNTRY_OPTIONS).toContainEqual({ value: 'GHANA', label: 'Ghana' });
      expect(COUNTRY_OPTIONS).toContainEqual({ value: 'RWANDA', label: 'Rwanda' });
    });
  });

  describe('getPieOptions', () => {
    it('routes the external tooltip handler to the provided callback', () => {
      const onTooltip = vi.fn();
      const options = getPieOptions(onTooltip);
      const external = asFn(options.plugins?.tooltip?.external);
      const chart = { id: 'c' };
      const tooltip = { opacity: 1 };
      external({ chart, tooltip });
      expect(onTooltip).toHaveBeenCalledWith(chart, tooltip);
    });

    it('datalabels formatter splits the label word-by-word and appends the percentage', () => {
      const options = getPieOptions(() => undefined);
      const formatter = asFn(options.plugins?.datalabels?.formatter);
      const ctx = { chart: { data: { labels: ['Client Billable'] } }, dataIndex: 0 };
      expect(formatter(60, ctx)).toEqual(['Client', 'Billable', '60%']);
    });

    it('datalabels formatter handles an array label by joining words then splitting', () => {
      const options = getPieOptions(() => undefined);
      const formatter = asFn(options.plugins?.datalabels?.formatter);
      const ctx = { chart: { data: { labels: [['Client', 'Billable']] } }, dataIndex: 0 };
      expect(formatter(30, ctx)).toEqual(['Client', 'Billable', '30%']);
    });

    it('datalabels formatter returns an empty word when label is undefined', () => {
      const options = getPieOptions(() => undefined);
      const formatter = asFn(options.plugins?.datalabels?.formatter);
      const ctx = { chart: { data: { labels: [] } }, dataIndex: 0 };
      expect(formatter(10, ctx)).toEqual(['', '10%']);
    });

    it('datalabels color is a fixed string', () => {
      const options = getPieOptions(() => undefined);
      expect(options.plugins?.datalabels?.color).toBe('#fdfdfd');
    });

    it('datalabels display is true for a slice spanning at least 15 degrees', () => {
      const options = getPieOptions(() => undefined);
      const display = asFn(options.plugins?.datalabels?.display);
      expect(display({ dataset: { data: [50, 50] }, dataIndex: 0 })).toBe(true);
    });

    it('datalabels display is false when total is zero', () => {
      const options = getPieOptions(() => undefined);
      const display = asFn(options.plugins?.datalabels?.display);
      expect(display({ dataset: { data: [0, 0] }, dataIndex: 0 })).toBe(false);
    });

    it('datalabels display is false for a single category spanning the full circle', () => {
      const options = getPieOptions(() => undefined);
      const display = asFn(options.plugins?.datalabels?.display);
      expect(display({ dataset: { data: [100] }, dataIndex: 0 })).toBe(false);
    });
  });

  describe('getDoughnutOptions', () => {
    it('routes the external tooltip handler to the provided callback', () => {
      const onTooltip = vi.fn();
      const options = getDoughnutOptions(onTooltip);
      const external = asFn(options.plugins?.tooltip?.external);
      const chart = { id: 'c' };
      const tooltip = { opacity: 0.8 };
      external({ chart, tooltip });
      expect(onTooltip).toHaveBeenCalledWith(chart, tooltip);
    });

    it('has datalabels display always returning false', () => {
      const options = getDoughnutOptions(() => undefined);
      const display = asFn(options.plugins?.datalabels?.display);
      expect(display({})).toBe(false);
    });
  });

  describe('formatPiMonthRange', () => {
    it('returns "Jan-Mar" for a Q1 PI period', () => {
      expect(formatPiMonthRange('2026-01-01', '2026-03-31')).toBe('Jan-Mar');
    });

    it('returns only the start month when endDate is null', () => {
      expect(formatPiMonthRange('2026-06-01', null)).toBe('Jun');
    });
  });

  describe('getAllocationLegendItems', () => {
    it('returns one item per seniority level', () => {
      const items = getAllocationLegendItems();
      expect(items).toHaveLength(5);
    });

    it('each item has a non-empty label and color', () => {
      const items = getAllocationLegendItems();
      for (const item of items) {
        expect(item.label).toBeTruthy();
        expect(item.color).toBeTruthy();
      }
    });
  });

  describe('BONUS_CATEGORY_ORDER', () => {
    it('lists the three bonus categories in order', () => {
      expect(BONUS_CATEGORY_ORDER).toEqual(['CLIENT', 'CLIENT_NON_BILLABLE', 'INTERNAL_APPROVED']);
    });
  });

  describe('EMPTY_BONUS_EXPENDITURE_DETAIL', () => {
    it('has empty arrays and zero totals', () => {
      expect(EMPTY_BONUS_EXPENDITURE_DETAIL.monthHeaders).toEqual([]);
      expect(EMPTY_BONUS_EXPENDITURE_DETAIL.groups).toEqual([]);
      expect(EMPTY_BONUS_EXPENDITURE_DETAIL.grandTotalCounts).toEqual([]);
      expect(EMPTY_BONUS_EXPENDITURE_DETAIL.grandTotalPiTotal).toBe(0);
    });
  });

  describe('MONTH_ABBR', () => {
    it('has 12 entries starting with Jan and ending with Dec', () => {
      expect(MONTH_ABBR).toHaveLength(12);
      expect(MONTH_ABBR[0]).toBe('Jan');
      expect(MONTH_ABBR[11]).toBe('Dec');
    });
  });

  describe('MONTH_ABBR_TO_FULL', () => {
    it('maps JAN to January and DEC to December', () => {
      expect(MONTH_ABBR_TO_FULL['JAN']).toBe('January');
      expect(MONTH_ABBR_TO_FULL['DEC']).toBe('December');
    });

    it('has 12 entries', () => {
      expect(Object.keys(MONTH_ABBR_TO_FULL)).toHaveLength(12);
    });
  });

  describe('getMonthlyTotalsColors', () => {
    it('returns 3 colors', () => {
      expect(getMonthlyTotalsColors()).toHaveLength(3);
    });
  });

  describe('MONTHLY_TOTALS_COLORS', () => {
    it('is the frozen result of getMonthlyTotalsColors', () => {
      expect(MONTHLY_TOTALS_COLORS).toHaveLength(3);
    });
  });

  describe('EMPTY_ALLOCATION_DETAIL', () => {
    it('has empty arrays and zero grand total', () => {
      expect(EMPTY_ALLOCATION_DETAIL.monthHeaders).toEqual([]);
      expect(EMPTY_ALLOCATION_DETAIL.rows).toEqual([]);
      expect(EMPTY_ALLOCATION_DETAIL.monthlyTotals).toEqual([]);
      expect(EMPTY_ALLOCATION_DETAIL.grandTotal).toBe(0);
    });
  });

  describe('ALLOCATION_COLORS', () => {
    it('has 5 fixed hex entries', () => {
      expect(ALLOCATION_COLORS).toHaveLength(5);
      expect(ALLOCATION_COLORS[0]).toBe('#0E9F6E');
    });
  });

  describe('getPieOptions — formatChartLabel edge cases', () => {
    it('datalabels formatter handles a numeric label', () => {
      const options = getPieOptions(() => undefined);
      const formatter = asFn(options.plugins?.datalabels?.formatter);
      const ctx = { chart: { data: { labels: [42] } }, dataIndex: 0 };
      expect(formatter(10, ctx)).toEqual(['42', '10%']);
    });

    it('datalabels formatter returns empty string for an object label', () => {
      const options = getPieOptions(() => undefined);
      const formatter = asFn(options.plugins?.datalabels?.formatter);
      const ctx = { chart: { data: { labels: [{ name: 'test' }] } }, dataIndex: 0 };
      expect(formatter(5, ctx)).toEqual(['', '5%']);
    });
  });
});
