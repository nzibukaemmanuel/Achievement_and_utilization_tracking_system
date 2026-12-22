import type { FrameworkListUrlState } from '@core/types/configuration.types';
import { buildFrameworkListQuery, parseFrameworkListQuery } from './framework-list-url.utils';

const defaults: FrameworkListUrlState = { search: '', status: '', page: 1, pageSize: 10 };

describe('framework-list-url.utils', () => {
  it('parses nothing from an empty query', () => {
    expect(parseFrameworkListQuery({})).toEqual({});
  });

  it('parses every valid value', () => {
    expect(
      parseFrameworkListQuery({ search: ' Std ', status: 'Active', page: '3', pageSize: '50' }),
    ).toEqual({ search: 'Std', status: 'Active', page: 3, pageSize: 50 });
  });

  it('ignores invalid values', () => {
    expect(parseFrameworkListQuery({ status: 'Weird', page: '0', pageSize: '7' })).toEqual({});
    expect(parseFrameworkListQuery({ page: 'abc' })).toEqual({});
  });

  it('nulls out defaults so they are removed from the URL', () => {
    expect(buildFrameworkListQuery(defaults)).toEqual({
      search: null,
      status: null,
      page: null,
      pageSize: null,
    });
  });

  it('round-trips non-default state', () => {
    const state: FrameworkListUrlState = {
      search: 'Std',
      status: 'Deactivated',
      page: 2,
      pageSize: 25,
    };
    const query = buildFrameworkListQuery(state) as Record<string, string>;
    expect(parseFrameworkListQuery(query)).toEqual(state);
  });
});
