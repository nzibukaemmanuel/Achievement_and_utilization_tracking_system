import { COUNTRY_FILTER_OPTIONS } from '@core/data/resource.data';
import { StaffingView } from '@core/enums/staffing-view.enum';
import { PAGE_SIZE, PAGE_SIZE_OPTIONS } from '@helpers/pagination.utils';

/** The bonus calculator selections that are kept in the URL so a reload or shared link restores them. */
export type BonusCalculatorUrlFilters = {
  employeeSearch: string;
  selectedMonth: string;
  countryFilter: string;
  staffingView: StaffingView;
  currentPage: number;
  pageSize: number;
};

export const BONUS_CALCULATOR_QUERY_KEYS = {
  bonusPeriodId: 'bonusPeriodId',
  search: 'search',
  month: 'month',
  country: 'country',
  staffingView: 'staffingView',
  page: 'page',
  pageSize: 'pageSize',
} as const;

const MONTHS_IN_YEAR = 12;
const STAFFING_VIEWS = Object.values(StaffingView) as string[];
const COUNTRY_VALUES = COUNTRY_FILTER_OPTIONS.map((o) => o.value).filter(Boolean);

type QueryParams = Record<string, string | undefined | null>;

function toPositiveInt(value: string | null | undefined): number | null {
  if (!value || !/^\d+$/.test(value)) return null;
  const n = Number(value);
  return n >= 1 ? n : null;
}

/** Reads the filters out of the URL, ignoring any value that is not valid. */
export function parseBonusCalculatorQuery(params: QueryParams): Partial<BonusCalculatorUrlFilters> {
  const filters: Partial<BonusCalculatorUrlFilters> = {};

  const search = params[BONUS_CALCULATOR_QUERY_KEYS.search]?.trim();
  if (search) filters.employeeSearch = search;

  const month = toPositiveInt(params[BONUS_CALCULATOR_QUERY_KEYS.month]);
  if (month && month <= MONTHS_IN_YEAR) filters.selectedMonth = String(month);

  const country = params[BONUS_CALCULATOR_QUERY_KEYS.country];
  if (country && COUNTRY_VALUES.includes(country)) filters.countryFilter = country;

  const view = params[BONUS_CALCULATOR_QUERY_KEYS.staffingView];
  if (view && STAFFING_VIEWS.includes(view)) filters.staffingView = view as StaffingView;

  const page = toPositiveInt(params[BONUS_CALCULATOR_QUERY_KEYS.page]);
  if (page) filters.currentPage = page;

  const pageSize = toPositiveInt(params[BONUS_CALCULATOR_QUERY_KEYS.pageSize]);
  if (pageSize && PAGE_SIZE_OPTIONS.includes(pageSize)) filters.pageSize = pageSize;

  return filters;
}

/**
 * Builds the query params for the current selections. Values left at their default are `null`, so
 * merging them into the URL removes them and keeps the link short.
 */
export function buildBonusCalculatorQuery(
  bonusPeriodId: string | null,
  filters: BonusCalculatorUrlFilters,
): Record<string, string | null> {
  const keys = BONUS_CALCULATOR_QUERY_KEYS;
  return {
    [keys.bonusPeriodId]: bonusPeriodId ?? null,
    [keys.search]: filters.employeeSearch.trim() || null,
    [keys.month]: filters.selectedMonth || null,
    [keys.country]: filters.countryFilter || null,
    [keys.staffingView]:
      filters.staffingView === StaffingView.Bonuses ? null : filters.staffingView,
    [keys.page]: filters.currentPage > 1 ? String(filters.currentPage) : null,
    [keys.pageSize]: filters.pageSize !== PAGE_SIZE ? String(filters.pageSize) : null,
  };
}
