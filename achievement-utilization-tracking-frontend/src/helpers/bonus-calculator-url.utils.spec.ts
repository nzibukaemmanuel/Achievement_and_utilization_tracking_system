import { StaffingView } from '@core/enums/staffing-view.enum';
import {
  buildBonusCalculatorQuery,
  parseBonusCalculatorQuery,
  type BonusCalculatorUrlFilters,
} from './bonus-calculator-url.utils';

const defaults: BonusCalculatorUrlFilters = {
  employeeSearch: '',
  selectedMonth: '',
  countryFilter: '',
  staffingView: StaffingView.Bonuses,
  currentPage: 1,
  pageSize: 10,
};

describe('bonus-calculator-url.utils', () => {
  describe('parseBonusCalculatorQuery', () => {
    it('returns nothing for an empty query', () => {
      expect(parseBonusCalculatorQuery({})).toEqual({});
    });

    it('reads every valid filter', () => {
      expect(
        parseBonusCalculatorQuery({
          search: ' Kwame ',
          month: '3',
          country: 'Ghana',
          staffingView: 'bonusScores',
          page: '4',
          pageSize: '25',
        }),
      ).toEqual({
        employeeSearch: 'Kwame',
        selectedMonth: '3',
        countryFilter: 'Ghana',
        staffingView: StaffingView.BonusScores,
        currentPage: 4,
        pageSize: 25,
      });
    });

    it('ignores invalid values', () => {
      expect(
        parseBonusCalculatorQuery({
          month: '13',
          country: 'Mars',
          staffingView: 'nope',
          page: '0',
          pageSize: '7',
        }),
      ).toEqual({});
      expect(parseBonusCalculatorQuery({ page: '-2' })).toEqual({});
      expect(parseBonusCalculatorQuery({ page: 'abc' })).toEqual({});
    });
  });

  describe('buildBonusCalculatorQuery', () => {
    it('nulls out default values so they are removed from the URL', () => {
      expect(buildBonusCalculatorQuery(null, defaults)).toEqual({
        bonusPeriodId: null,
        search: null,
        month: null,
        country: null,
        staffingView: null,
        page: null,
        pageSize: null,
      });
    });

    it('serialises non-default selections', () => {
      expect(
        buildBonusCalculatorQuery('bp-1', {
          employeeSearch: 'Ama',
          selectedMonth: '6',
          countryFilter: 'Rwanda',
          staffingView: StaffingView.Scores,
          currentPage: 3,
          pageSize: 50,
        }),
      ).toEqual({
        bonusPeriodId: 'bp-1',
        search: 'Ama',
        month: '6',
        country: 'Rwanda',
        staffingView: 'scores',
        page: '3',
        pageSize: '50',
      });
    });

    it('round-trips through parse', () => {
      const filters: BonusCalculatorUrlFilters = {
        employeeSearch: 'Ama',
        selectedMonth: '6',
        countryFilter: 'Rwanda',
        staffingView: StaffingView.BonusScores,
        currentPage: 2,
        pageSize: 100,
      };
      const query = buildBonusCalculatorQuery('bp-1', filters) as Record<string, string>;
      expect(parseBonusCalculatorQuery(query)).toEqual(filters);
    });
  });
});
