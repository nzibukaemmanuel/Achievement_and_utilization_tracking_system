import { CONFIGURATIONS_FILTER_OPTIONS } from '@core/data/configurations.data';
import type { FrameworkListUrlState } from '@core/types/configuration.types';
import { PAGE_SIZE, PAGE_SIZE_OPTIONS } from '@helpers/pagination.utils';

export const FRAMEWORK_LIST_QUERY_KEYS = {
  search: 'search',
  status: 'status',
  page: 'page',
  pageSize: 'pageSize',
} as const;

const STATUS_VALUES = CONFIGURATIONS_FILTER_OPTIONS.map((o) => o.value).filter(Boolean);

type QueryParams = Record<string, string | undefined | null>;

function toPositiveInt(value: string | null | undefined): number | null {
  if (!value || !/^\d+$/.test(value)) return null;
  const n = Number(value);
  return n >= 1 ? n : null;
}

/** Reads the selections out of the URL, ignoring any value that is not valid. */
export function parseFrameworkListQuery(params: QueryParams): Partial<FrameworkListUrlState> {
  const state: Partial<FrameworkListUrlState> = {};

  const search = params[FRAMEWORK_LIST_QUERY_KEYS.search]?.trim();
  if (search) state.search = search;

  const status = params[FRAMEWORK_LIST_QUERY_KEYS.status];
  if (status && STATUS_VALUES.includes(status)) state.status = status;

  const page = toPositiveInt(params[FRAMEWORK_LIST_QUERY_KEYS.page]);
  if (page) state.page = page;

  const pageSize = toPositiveInt(params[FRAMEWORK_LIST_QUERY_KEYS.pageSize]);
  if (pageSize && PAGE_SIZE_OPTIONS.includes(pageSize)) state.pageSize = pageSize;

  return state;
}

/** Builds the query params; defaults are `null` so merging them into the URL removes them. */
export function buildFrameworkListQuery(
  state: FrameworkListUrlState,
): Record<string, string | null> {
  const keys = FRAMEWORK_LIST_QUERY_KEYS;
  return {
    [keys.search]: state.search.trim() || null,
    [keys.status]: state.status || null,
    [keys.page]: state.page > 1 ? String(state.page) : null,
    [keys.pageSize]: state.pageSize !== PAGE_SIZE ? String(state.pageSize) : null,
  };
}
