import { filterEarnedBonuses } from './bonus-scores-filter.utils';
import type { EarnedBonusItem } from '@core/types/bonus-scores.types';

const bonus = (id: string, fullName: string, country: string): EarnedBonusItem => ({
  id: `b-${id}`,
  employee: { id, fullName, country },
  score: 80,
  amount: 100,
  maxBonus: 200,
});

const bonuses = [
  bonus('1', 'Ama Mensah', 'GHANA'),
  bonus('2', 'John Doe', 'RWANDA'),
  bonus('3', 'Jane Roe', 'GHANA'),
];
const projects = new Map([
  ['1', 'Alpha'],
  ['2', 'Beta'],
  ['3', 'Alpha'],
]);
const none = { project: '', country: '', search: '' };

describe('filterEarnedBonuses', () => {
  it('returns everything when no filter is set', () => {
    expect(filterEarnedBonuses(bonuses, none, projects)).toHaveLength(3);
  });

  it('filters by project', () => {
    const result = filterEarnedBonuses(bonuses, { ...none, project: 'Alpha' }, projects);
    expect(result.map((b) => b.employee.id)).toEqual(['1', '3']);
  });

  it('filters by display country', () => {
    const result = filterEarnedBonuses(bonuses, { ...none, country: 'Rwanda' }, projects);
    expect(result.map((b) => b.employee.id)).toEqual(['2']);
  });

  it('searches by name or project, ignoring case and spacing around the text', () => {
    expect(
      filterEarnedBonuses(bonuses, { ...none, search: '  jane ' }, projects).map(
        (b) => b.employee.id,
      ),
    ).toEqual(['3']);
    expect(
      filterEarnedBonuses(bonuses, { ...none, search: 'beta' }, projects).map((b) => b.employee.id),
    ).toEqual(['2']);
  });

  it('does not change the list it is given', () => {
    const input = [...bonuses];
    filterEarnedBonuses(input, { ...none, search: 'zzz' }, projects);
    expect(input).toHaveLength(3);
  });
});
