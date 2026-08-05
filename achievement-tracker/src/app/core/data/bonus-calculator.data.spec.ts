import type { TemplateRef } from '@angular/core';
import type { EarnedBonusItem } from '@core/types/bonus-scores.types';
import type { IndividualMonthlyScoreItem } from '@core/types/bonus-calculator.types';
import type { ScoreColumn, TextColumn } from '@core/types/table.types';
import {
  BONUS_CALCULATOR_TABS,
  BONUS_SCORES_TABS,
  MONTH_FILTER_OPTIONS,
  SENIORITY_LABELS,
  buildBonusScoresColumns,
  buildMonthlyScoreColumns,
  buildMonthlyScoreTableGroups,
} from './bonus-calculator.data';

function mockTemplateRef<T>(): TemplateRef<T> {
  return {} as unknown as TemplateRef<T>;
}

const mockBonusScoreTpl = mockTemplateRef<{ $implicit: EarnedBonusItem }>();
const mockMonthlyScoreTpl = mockTemplateRef<{ $implicit: IndividualMonthlyScoreItem }>();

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
    it('returns 6 columns', () => {
      const cols = buildBonusScoresColumns(
        mockBonusScoreTpl,
        mockBonusScoreTpl,
        new Map(),
        new Map(),
      );
      expect(cols).toHaveLength(6);
    });

    it('first column is an Employee Name template column', () => {
      const cols = buildBonusScoresColumns(
        mockBonusScoreTpl,
        mockBonusScoreTpl,
        new Map(),
        new Map(),
      );
      expect(cols[0]).toMatchObject({ kind: 'template', header: 'Employee Name' });
    });

    it('Project column cell returns project name from map', () => {
      const projectMap = new Map([['emp-1', 'Amali Project']]);
      const cols = buildBonusScoresColumns(
        mockBonusScoreTpl,
        mockBonusScoreTpl,
        projectMap,
        new Map(),
      );
      const cell = (cols[1] as TextColumn<EarnedBonusItem>).cell;
      expect(cell({ employee: { id: 'emp-1' } } as EarnedBonusItem)).toBe('Amali Project');
    });

    it('Project column cell returns "—" for unknown employee', () => {
      const cols = buildBonusScoresColumns(
        mockBonusScoreTpl,
        mockBonusScoreTpl,
        new Map(),
        new Map(),
      );
      const cell = (cols[1] as TextColumn<EarnedBonusItem>).cell;
      expect(cell({ employee: { id: 'unknown' } } as EarnedBonusItem)).toBe('—');
    });

    it('Position column cell returns label from SENIORITY_LABELS', () => {
      const seniorityMap = new Map([['emp-1', 'EX']]);
      const cols = buildBonusScoresColumns(
        mockBonusScoreTpl,
        mockBonusScoreTpl,
        new Map(),
        seniorityMap,
      );
      const cell = (cols[2] as TextColumn<EarnedBonusItem>).cell;
      expect(cell({ employee: { id: 'emp-1' } } as EarnedBonusItem)).toBe('Expert');
    });

    it('Position column cell returns "—" when employee not in map', () => {
      const cols = buildBonusScoresColumns(
        mockBonusScoreTpl,
        mockBonusScoreTpl,
        new Map(),
        new Map(),
      );
      const cell = (cols[2] as TextColumn<EarnedBonusItem>).cell;
      expect(cell({ employee: { id: 'missing' } } as EarnedBonusItem)).toBe('—');
    });

    it('Position column cell returns raw code for unrecognised seniority', () => {
      const seniorityMap = new Map([['emp-2', 'XX']]);
      const cols = buildBonusScoresColumns(
        mockBonusScoreTpl,
        mockBonusScoreTpl,
        new Map(),
        seniorityMap,
      );
      const cell = (cols[2] as TextColumn<EarnedBonusItem>).cell;
      expect(cell({ employee: { id: 'emp-2' } } as EarnedBonusItem)).toBe('XX');
    });

    it('Country column cell maps backend country code to display label', () => {
      const cols = buildBonusScoresColumns(
        mockBonusScoreTpl,
        mockBonusScoreTpl,
        new Map(),
        new Map(),
      );
      const cell = (cols[3] as TextColumn<EarnedBonusItem>).cell;
      expect(cell({ employee: { id: 'emp-1', country: 'GHANA' } } as EarnedBonusItem)).toBe(
        'Ghana',
      );
      expect(cell({ employee: { id: 'emp-1', country: 'RWANDA' } } as EarnedBonusItem)).toBe(
        'Rwanda',
      );
      expect(cell({ employee: { id: 'emp-1', country: 'UNKNOWN' } } as EarnedBonusItem)).toBe('—');
    });

    it('Bonus Scores column cell formats score with 2 decimal places and % suffix', () => {
      const cols = buildBonusScoresColumns(
        mockBonusScoreTpl,
        mockBonusScoreTpl,
        new Map(),
        new Map(),
      );
      const cell = (cols[4] as TextColumn<EarnedBonusItem>).cell;
      expect(cell({ score: 87.5 } as EarnedBonusItem)).toBe('87.50%');
      expect(cell({ score: 100 } as EarnedBonusItem)).toBe('100.00%');
    });
  });

  describe('buildMonthlyScoreColumns()', () => {
    it('returns 7 columns', () => {
      const cols = buildMonthlyScoreColumns(mockMonthlyScoreTpl);
      expect(cols).toHaveLength(7);
    });

    it('first column is the Employee Name template column', () => {
      const cols = buildMonthlyScoreColumns(mockMonthlyScoreTpl);
      expect(cols[0]).toMatchObject({ kind: 'template', header: 'Employee Name' });
    });

    it('Project column cell returns project name', () => {
      const cols = buildMonthlyScoreColumns(mockMonthlyScoreTpl);
      const cell = (cols[1] as TextColumn<IndividualMonthlyScoreItem>).cell;
      expect(cell({ project: { name: 'My Project' } } as IndividualMonthlyScoreItem)).toBe(
        'My Project',
      );
    });

    it('Position column cell maps seniority level codes', () => {
      const cols = buildMonthlyScoreColumns(mockMonthlyScoreTpl);
      const cell = (cols[2] as TextColumn<IndividualMonthlyScoreItem>).cell;
      expect(cell({ seniorityLevel: 'PR' } as IndividualMonthlyScoreItem)).toBe('Principal');
    });

    it('Position column cell falls back to raw code for unknown level', () => {
      const cols = buildMonthlyScoreColumns(mockMonthlyScoreTpl);
      const cell = (cols[2] as TextColumn<IndividualMonthlyScoreItem>).cell;
      expect(cell({ seniorityLevel: 'ZZ' } as IndividualMonthlyScoreItem)).toBe('ZZ');
    });

    it('Country column cell maps backend country code to display label', () => {
      const cols = buildMonthlyScoreColumns(mockMonthlyScoreTpl);
      const cell = (cols[3] as TextColumn<IndividualMonthlyScoreItem>).cell;
      expect(cell({ employee: { country: 'GHANA' } } as IndividualMonthlyScoreItem)).toBe('Ghana');
      expect(cell({ employee: { country: 'UNKNOWN' } } as IndividualMonthlyScoreItem)).toBe('—');
    });

    it('Capacity column cell appends % symbol', () => {
      const cols = buildMonthlyScoreColumns(mockMonthlyScoreTpl);
      const cell = (cols[4] as TextColumn<IndividualMonthlyScoreItem>).cell;
      expect(cell({ capacityPercent: 75 } as IndividualMonthlyScoreItem)).toBe('75%');
    });

    it('Project Score column cell formats taScore with 2 decimal places', () => {
      const cols = buildMonthlyScoreColumns(mockMonthlyScoreTpl);
      const cell = (cols[5] as TextColumn<IndividualMonthlyScoreItem>).cell;
      expect(cell({ pta: { taScore: 92.1 } } as IndividualMonthlyScoreItem)).toBe('92.10%');
    });

    it('Attained Bonus column cell formats score with 2 decimal places', () => {
      const cols = buildMonthlyScoreColumns(mockMonthlyScoreTpl);
      const cell = (cols[6] as TextColumn<IndividualMonthlyScoreItem>).cell;
      expect(cell({ score: 42.5 } as IndividualMonthlyScoreItem)).toBe('42.50%');
    });
  });

  describe('buildMonthlyScoreColumns() - finance mode', () => {
    it('returns 6 columns', () => {
      const cols = buildMonthlyScoreColumns(mockMonthlyScoreTpl, true);
      expect(cols).toHaveLength(6);
    });

    it('first column is the Employee Name template column', () => {
      const cols = buildMonthlyScoreColumns(mockMonthlyScoreTpl, true);
      expect(cols[0]).toMatchObject({ kind: 'template', header: 'Employee Name' });
    });

    it('Position column cell maps seniority level codes', () => {
      const cols = buildMonthlyScoreColumns(mockMonthlyScoreTpl, true);
      const cell = (cols[1] as TextColumn<IndividualMonthlyScoreItem>).cell;
      expect(cell({ seniorityLevel: 'SA' } as IndividualMonthlyScoreItem)).toBe('Senior Associate');
    });

    it('Country column cell maps backend country code to display label', () => {
      const cols = buildMonthlyScoreColumns(mockMonthlyScoreTpl, true);
      const cell = (cols[2] as TextColumn<IndividualMonthlyScoreItem>).cell;
      expect(cell({ employee: { country: 'GHANA' } } as IndividualMonthlyScoreItem)).toBe('Ghana');
      expect(cell({ employee: { country: 'RWANDA' } } as IndividualMonthlyScoreItem)).toBe(
        'Rwanda',
      );
      expect(cell({ employee: { country: 'UNKNOWN' } } as IndividualMonthlyScoreItem)).toBe('—');
    });

    it('Max Amount column is labeled "Max Amount"', () => {
      const cols = buildMonthlyScoreColumns(mockMonthlyScoreTpl, true);
      expect(cols[3]).toMatchObject({ header: 'Max Amount' });
    });

    it('Max Amount column cell returns "—" for an unmapped employee', () => {
      const cols = buildMonthlyScoreColumns(mockMonthlyScoreTpl, true);
      const cell = (cols[3] as TextColumn<IndividualMonthlyScoreItem>).cell;
      expect(cell({ employee: { id: 'missing' } } as IndividualMonthlyScoreItem)).toBe('—');
    });

    it('Max Amount column cell returns the period-cumulative maxBonus from the map', () => {
      const maxBonusMap = new Map([['emp-1', 6000]]);
      const cols = buildMonthlyScoreColumns(mockMonthlyScoreTpl, true, new Map(), maxBonusMap);
      const cell = (cols[3] as TextColumn<IndividualMonthlyScoreItem>).cell;
      expect(cell({ employee: { id: 'emp-1' } } as IndividualMonthlyScoreItem)).toBe('6000');
    });

    it('Max Salary column cell returns the mapped value as a plain amount when not editing', () => {
      const maxPercentOfSalaryMap = new Map([['emp-1', 12.5]]);
      const cols = buildMonthlyScoreColumns(mockMonthlyScoreTpl, true, maxPercentOfSalaryMap);
      const cell = (cols[4] as TextColumn<IndividualMonthlyScoreItem>).cell;
      expect(cell({ employee: { id: 'emp-1' } } as IndividualMonthlyScoreItem)).toBe('12.5');
    });

    it('Max Salary column cell returns "—" for an unmapped employee when not editing', () => {
      const cols = buildMonthlyScoreColumns(mockMonthlyScoreTpl, true);
      const cell = (cols[4] as TextColumn<IndividualMonthlyScoreItem>).cell;
      expect(cell({ employee: { id: 'missing' } } as IndividualMonthlyScoreItem)).toBe('—');
    });

    it('Max Salary column becomes an editable score column when editing', () => {
      const onSalaryEdit = vi.fn();
      const cols = buildMonthlyScoreColumns(mockMonthlyScoreTpl, true, new Map(), new Map(), {
        isEditingSalary: true,
        salaryEdits: { 'emp-1': '15' },
        salaryEditErrors: {},
        onSalaryEdit,
      });
      expect(cols[4]).toMatchObject({ kind: 'score', header: 'Max Salary' });
      const scoreColumn = cols[4] as ScoreColumn<IndividualMonthlyScoreItem>;
      const employee = { employee: { id: 'emp-1' } } as IndividualMonthlyScoreItem;
      expect(scoreColumn.cell(employee)).toBe('15');
      scoreColumn.onInput?.(employee, '20');
      expect(onSalaryEdit).toHaveBeenCalledWith('emp-1', '20');
    });

    it('Max Salary editable column cell is blank for an empty edit', () => {
      const cols = buildMonthlyScoreColumns(mockMonthlyScoreTpl, true, new Map(), new Map(), {
        isEditingSalary: true,
        salaryEdits: {},
        salaryEditErrors: {},
        onSalaryEdit: vi.fn(),
      });
      const scoreColumn = cols[4] as ScoreColumn<IndividualMonthlyScoreItem>;
      const employee = { employee: { id: 'emp-1' } } as IndividualMonthlyScoreItem;
      expect(scoreColumn.cell(employee)).toBe('');
    });

    it('Max Salary editable column surfaces the error for the row', () => {
      const cols = buildMonthlyScoreColumns(mockMonthlyScoreTpl, true, new Map(), new Map(), {
        isEditingSalary: true,
        salaryEdits: {},
        salaryEditErrors: { 'emp-1': 'Required' },
        onSalaryEdit: vi.fn(),
      });
      const scoreColumn = cols[4] as ScoreColumn<IndividualMonthlyScoreItem>;
      const employee = { employee: { id: 'emp-1' } } as IndividualMonthlyScoreItem;
      expect(scoreColumn.error?.(employee)).toBe('Required');
    });

    it('Bonus Scores column cell formats score with 2 decimal places', () => {
      const cols = buildMonthlyScoreColumns(mockMonthlyScoreTpl, true);
      const cell = (cols[5] as TextColumn<IndividualMonthlyScoreItem>).cell;
      expect(cell({ score: 33.33 } as IndividualMonthlyScoreItem)).toBe('33.33%');
    });
  });

  describe('buildMonthlyScoreTableGroups()', () => {
    it('returns an empty array when given no scores', () => {
      expect(buildMonthlyScoreTableGroups([])).toEqual([]);
    });

    it('maps each EmployeeScoreGroup to a TableGroup', () => {
      const primary = { id: 'row-1' } as IndividualMonthlyScoreItem;
      const extra = { id: 'row-2' } as IndividualMonthlyScoreItem;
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
