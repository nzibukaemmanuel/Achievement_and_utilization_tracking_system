import {
  bonusScoresExportBaseName,
  buildBonusScoresExportPayload,
  describeAppliedFilters,
  toBonusScoreExportRow,
  toBonusScoreExportWarnings,
} from './bonus-scores-export.data';
import type { BonusComputeSkip } from '@core/types/bonus-calculator.types';
import type { EarnedBonusItem } from '@core/types/bonus-scores.types';

const bonus = (id: string, country = 'GHANA', score = 85): EarnedBonusItem => ({
  id: `b-${id}`,
  employee: { id, fullName: `Person ${id}`, country },
  score,
  amount: 100,
  maxBonus: 200,
});

const skip = (over: Partial<BonusComputeSkip> = {}): BonusComputeSkip => ({
  id: 's-1',
  employee: { id: '1', fullName: 'Person 1' },
  project: { id: 'p-1', name: 'Alpha' },
  periodMonth: 1,
  periodYear: 2025,
  reason: 'NO_CLOCKIT_HOURS',
  detail: null,
  ...over,
});

const projects = new Map([['1', 'Alpha']]);
const levels = new Map([['1', 'SA']]);
const noFilters = { project: '', country: '', search: '' };

describe('toBonusScoreExportRow', () => {
  it('resolves project, position, country and score the way the page shows them', () => {
    expect(toBonusScoreExportRow(bonus('1'), projects, levels)).toEqual({
      employeeName: 'Person 1',
      project: 'Alpha',
      position: 'Senior Associate',
      country: 'Ghana',
      bonusScore: '85.00%',
    });
  });

  it('shows a dash for what is not known', () => {
    const row = toBonusScoreExportRow(bonus('9', 'MARS'), projects, levels);
    expect(row.project).toBe('—');
    expect(row.position).toBe('—');
    expect(row.country).toBe('—');
  });

  it('keeps a position that has no label as it is', () => {
    expect(toBonusScoreExportRow(bonus('1'), projects, new Map([['1', 'Custom']])).position).toBe(
      'Custom',
    );
  });
});

describe('toBonusScoreExportWarnings', () => {
  it('groups the months of one skip into one warning with a date range', () => {
    const warnings = toBonusScoreExportWarnings([skip(), skip({ id: 's-2', periodMonth: 3 })]);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatchObject({
      employeeName: 'Person 1',
      project: 'Alpha',
      reason: 'No Clock-IT hours logged',
      dates: '01/2025 - 03/2025',
    });
    expect(warnings[0].action).toContain('Sync the missing Clock-IT data');
  });

  it('puts the detail in brackets after the reason', () => {
    const [w] = toBonusScoreExportWarnings([
      skip({ reason: 'POSITION_NOT_ELIGIBLE', detail: 'Intern' }),
    ]);
    expect(w.reason).toBe('Position is not eligible for the bonus (Position: Intern)');
  });

  it('shows a dash for dates when the whole project was skipped', () => {
    const [w] = toBonusScoreExportWarnings([
      skip({ reason: 'NO_TARGET_ACHIEVEMENT', periodMonth: null, periodYear: null }),
    ]);
    expect(w.dates).toBe('—');
  });

  it('returns nothing when there are no skips', () => {
    expect(toBonusScoreExportWarnings([])).toEqual([]);
  });
});

describe('describeAppliedFilters', () => {
  it('is empty when nothing is filtered', () => {
    expect(describeAppliedFilters(noFilters)).toEqual([]);
  });

  it('names each filter in effect', () => {
    expect(describeAppliedFilters({ project: 'Alpha', country: 'Ghana', search: ' jo ' })).toEqual([
      'Search: jo',
      'Project: Alpha',
      'Country: Ghana',
    ]);
  });
});

describe('buildBonusScoresExportPayload', () => {
  it('combines rows, warnings, filters and period', () => {
    const payload = buildBonusScoresExportPayload({
      periodCode: 'BP1',
      periodLabel: 'BP1 (Jan–Mar)',
      bonuses: [bonus('1')],
      skips: [skip()],
      projectMap: projects,
      seniorityMap: levels,
      filters: { ...noFilters, country: 'Ghana' },
      generatedAt: 'now',
    });
    expect(payload.periodCode).toBe('BP1');
    expect(payload.rows).toHaveLength(1);
    expect(payload.warnings).toHaveLength(1);
    expect(payload.appliedFilters).toEqual(['Country: Ghana']);
    expect(payload.generatedAt).toBe('now');
  });
});

describe('bonusScoresExportBaseName', () => {
  it('names the file after the period code', () => {
    expect(bonusScoresExportBaseName('BP 1')).toBe('bonus-scores-BP-1');
  });

  it('falls back to a plain name without a code', () => {
    expect(bonusScoresExportBaseName('  ')).toBe('bonus-scores');
  });
});
