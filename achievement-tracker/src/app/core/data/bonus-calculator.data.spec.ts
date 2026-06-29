import type { TemplateRef } from '@angular/core';
import {
  BONUS_CALCULATOR_TABS,
  BONUS_SCORES_TABS,
  MONTH_FILTER_OPTIONS,
  SENIORITY_LABELS,
  buildBonusScoresColumns,
  buildMonthlyScoreColumns,
  buildMonthlyScoreTableGroups,
} from './bonus-calculator.data';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mockTpl = {} as TemplateRef<any>;

describe('bonus-calculator.data', () => {
  describe('MONTH_FILTER_OPTIONS', () => {
    it('has 13 entries (All Months + 12 calendar months)', () => {
      expect(MONTH_FILTER_OPTIONS).toHaveLength(13);
    });

    it('first entry is All Months with empty value', () => {
      expect(MONTH_FILTER_OPTIONS[0]).toEqual({ value: '', label: 'All Months' });
    });

    it('last entry is December with value "12"', () => {
      expect(MONTH_FILTER_OPTIONS[12]).toEqual({ value: '12', label: 'December' });
    });
  });

  describe('SENIORITY_LABELS', () => {
    it('maps PR to Principal', () => {
      expect(SENIORITY_LABELS['PR']).toBe('Principal');
    });

    it('maps SA to Senior Associate', () => {
      expect(SENIORITY_LABELS['SA']).toBe('Senior Associate');
    });

    it('maps JA to Junior Associate', () => {
      expect(SENIORITY_LABELS['JA']).toBe('Junior Associate');
    });

    it('maps EX to Expert', () => {
      expect(SENIORITY_LABELS['EX']).toBe('Expert');
    });

    it('maps AS to Associate', () => {
      expect(SENIORITY_LABELS['AS']).toBe('Associate');
    });
  });

  describe('buildBonusScoresColumns()', () => {
    it('returns 5 columns', () => {
      const cols = buildBonusScoresColumns(mockTpl, mockTpl, new Map(), new Map());
      expect(cols).toHaveLength(5);
    });

    it('first column is an Employee Name template column', () => {
      const cols = buildBonusScoresColumns(mockTpl, mockTpl, new Map(), new Map());
      expect(cols[0]).toMatchObject({ kind: 'template', header: 'Employee Name' });
    });

    it('Project column cell returns project name from map', () => {
      const projectMap = new Map([['emp-1', 'Amali Project']]);
      const cols = buildBonusScoresColumns(mockTpl, mockTpl, projectMap, new Map());
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cell = (cols[1] as any).cell;
      expect(cell({ employee: { id: 'emp-1' } })).toBe('Amali Project');
    });

    it('Project column cell returns "—" for unknown employee', () => {
      const cols = buildBonusScoresColumns(mockTpl, mockTpl, new Map(), new Map());
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cell = (cols[1] as any).cell;
      expect(cell({ employee: { id: 'unknown' } })).toBe('—');
    });

    it('Position column cell returns label from SENIORITY_LABELS', () => {
      const seniorityMap = new Map([['emp-1', 'EX']]);
      const cols = buildBonusScoresColumns(mockTpl, mockTpl, new Map(), seniorityMap);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cell = (cols[2] as any).cell;
      expect(cell({ employee: { id: 'emp-1' } })).toBe('Expert');
    });

    it('Position column cell returns "—" when employee not in map', () => {
      const cols = buildBonusScoresColumns(mockTpl, mockTpl, new Map(), new Map());
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cell = (cols[2] as any).cell;
      expect(cell({ employee: { id: 'missing' } })).toBe('—');
    });

    it('Position column cell returns raw code for unrecognised seniority', () => {
      const seniorityMap = new Map([['emp-2', 'XX']]);
      const cols = buildBonusScoresColumns(mockTpl, mockTpl, new Map(), seniorityMap);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cell = (cols[2] as any).cell;
      expect(cell({ employee: { id: 'emp-2' } })).toBe('XX');
    });

    it('Bonus Scores column cell formats score with 2 decimal places and % suffix', () => {
      const cols = buildBonusScoresColumns(mockTpl, mockTpl, new Map(), new Map());
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cell = (cols[3] as any).cell;
      expect(cell({ score: 87.5 })).toBe('87.50%');
      expect(cell({ score: 100 })).toBe('100.00%');
    });
  });

  describe('buildMonthlyScoreColumns() - staffing mode', () => {
    it('returns 6 columns', () => {
      const cols = buildMonthlyScoreColumns(mockTpl, false);
      expect(cols).toHaveLength(6);
    });

    it('first column is the Employee Name template column', () => {
      const cols = buildMonthlyScoreColumns(mockTpl, false);
      expect(cols[0]).toMatchObject({ kind: 'template', header: 'Employee Name' });
    });

    it('Project column cell returns project name', () => {
      const cols = buildMonthlyScoreColumns(mockTpl, false);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cell = (cols[1] as any).cell;
      expect(cell({ project: { name: 'My Project' } })).toBe('My Project');
    });

    it('Position column cell maps seniority level codes', () => {
      const cols = buildMonthlyScoreColumns(mockTpl, false);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cell = (cols[2] as any).cell;
      expect(cell({ seniorityLevel: 'PR' })).toBe('Principal');
    });

    it('Position column cell falls back to raw code for unknown level', () => {
      const cols = buildMonthlyScoreColumns(mockTpl, false);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cell = (cols[2] as any).cell;
      expect(cell({ seniorityLevel: 'ZZ' })).toBe('ZZ');
    });

    it('Capacity column cell appends % symbol', () => {
      const cols = buildMonthlyScoreColumns(mockTpl, false);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cell = (cols[3] as any).cell;
      expect(cell({ capacityPercent: 75 })).toBe('75%');
    });

    it('Project Score column cell formats taScore with 2 decimal places', () => {
      const cols = buildMonthlyScoreColumns(mockTpl, false);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cell = (cols[4] as any).cell;
      expect(cell({ pta: { taScore: 92.1 } })).toBe('92.10%');
    });

    it('Attained Bonus column cell formats weightedAmount with 2 decimal places', () => {
      const cols = buildMonthlyScoreColumns(mockTpl, false);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cell = (cols[5] as any).cell;
      expect(cell({ weightedAmount: 42.5 })).toBe('42.50%');
    });
  });

  describe('buildMonthlyScoreColumns() - finance mode', () => {
    it('returns 4 columns', () => {
      const cols = buildMonthlyScoreColumns(mockTpl, true);
      expect(cols).toHaveLength(4);
    });

    it('first column is the Employee Name template column', () => {
      const cols = buildMonthlyScoreColumns(mockTpl, true);
      expect(cols[0]).toMatchObject({ kind: 'template', header: 'Employee Name' });
    });

    it('Position column cell maps seniority level codes', () => {
      const cols = buildMonthlyScoreColumns(mockTpl, true);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cell = (cols[1] as any).cell;
      expect(cell({ seniorityLevel: 'SA' })).toBe('Senior Associate');
    });

    it('Max Bonus column cell returns "—" for null maxBonus', () => {
      const cols = buildMonthlyScoreColumns(mockTpl, true);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cell = (cols[2] as any).cell;
      expect(cell({ maxBonus: null })).toBe('—');
    });

    it('Max Bonus column cell stringifies numeric maxBonus', () => {
      const cols = buildMonthlyScoreColumns(mockTpl, true);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cell = (cols[2] as any).cell;
      expect(cell({ maxBonus: 5000 })).toBe('5000');
    });

    it('Bonus Scores column cell formats weightedAmount with 2 decimal places', () => {
      const cols = buildMonthlyScoreColumns(mockTpl, true);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cell = (cols[3] as any).cell;
      expect(cell({ weightedAmount: 33.33 })).toBe('33.33%');
    });
  });

  describe('buildMonthlyScoreTableGroups()', () => {
    it('returns an empty array when given no scores', () => {
      expect(buildMonthlyScoreTableGroups([])).toEqual([]);
    });

    it('maps each EmployeeScoreGroup to a TableGroup', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const primary = { id: 'row-1' } as any;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const extra = { id: 'row-2' } as any;
      const result = buildMonthlyScoreTableGroups([
        { employeeId: 'emp-1', primary, extras: [] },
        { employeeId: 'emp-2', primary, extras: [extra] },
      ]);
      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({ groupId: 'emp-1', primary, extras: [] });
      expect(result[1]).toEqual({ groupId: 'emp-2', primary, extras: [extra] });
    });
  });

  describe('BONUS_CALCULATOR_TABS', () => {
    it('contains Staffing and Finance tabs', () => {
      const labels = BONUS_CALCULATOR_TABS.map((t) => t.label);
      expect(labels).toEqual(['Staffing', 'Finance']);
    });

    it('Staffing tab routes to /bonus-calculator/staffing', () => {
      expect(BONUS_CALCULATOR_TABS[0].route).toBe('/bonus-calculator/staffing');
    });
  });

  describe('BONUS_SCORES_TABS', () => {
    it('contains Staffing and Finance tabs', () => {
      const labels = BONUS_SCORES_TABS.map((t) => t.label);
      expect(labels).toEqual(['Staffing', 'Finance']);
    });

    it('Staffing tab routes to /bonus-calculator/bonus-scores/staffing', () => {
      expect(BONUS_SCORES_TABS[0].route).toBe('/bonus-calculator/bonus-scores/staffing');
    });
  });
});
