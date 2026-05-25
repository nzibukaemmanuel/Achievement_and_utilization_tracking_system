import {
  SCORING_FRAMEWORK_COLUMNS,
  SCORING_FRAMEWORK_STATUS_CONFIG,
} from './scoring-framework-table.data';
import type { ScoringFramework } from '@configurations/types/scoring-framework.types';

const makeFramework = (overrides: Partial<ScoringFramework> = {}): ScoringFramework => ({
  id: 'fw-1',
  name: 'Standard Framework',
  status: 'Active',
  createdAt: '1 Jan 2025',
  createdBy: 'Alice Boateng',
  weights: {},
  ...overrides,
});

describe('SCORING_FRAMEWORK_COLUMNS', () => {
  it('has three columns', () => {
    expect(SCORING_FRAMEWORK_COLUMNS).toHaveLength(3);
  });

  it('first column header is "Scoring Framework" and returns framework name', () => {
    const col = SCORING_FRAMEWORK_COLUMNS[0]!;
    const fw = makeFramework();
    expect(col.header).toBe('Scoring Framework');
    expect((col as { cell: (f: ScoringFramework) => string }).cell(fw)).toBe('Standard Framework');
  });

  it('second column header is "Created At" and returns createdAt', () => {
    const col = SCORING_FRAMEWORK_COLUMNS[1]!;
    const fw = makeFramework({ createdAt: '5 Mar 2025' });
    expect(col.header).toBe('Created At');
    expect((col as { cell: (f: ScoringFramework) => string }).cell(fw)).toBe('5 Mar 2025');
  });

  it('third column header is "Created By" and returns createdBy', () => {
    const col = SCORING_FRAMEWORK_COLUMNS[2]!;
    const fw = makeFramework({ createdBy: 'Bob Mensah' });
    expect(col.header).toBe('Created By');
    expect((col as { cell: (f: ScoringFramework) => string }).cell(fw)).toBe('Bob Mensah');
  });
});

describe('SCORING_FRAMEWORK_STATUS_CONFIG', () => {
  it('value() returns the status field', () => {
    const fw = makeFramework({ status: 'Deactivated' });
    expect(SCORING_FRAMEWORK_STATUS_CONFIG.value(fw)).toBe('Deactivated');
  });

  it('activeValue is "Active"', () => {
    expect(SCORING_FRAMEWORK_STATUS_CONFIG.activeValue).toBe('Active');
  });

  it('activeClasses contains green styling', () => {
    expect(SCORING_FRAMEWORK_STATUS_CONFIG.activeClasses).toContain('green');
  });

  it('inactiveClasses contains brandDarkBlue styling', () => {
    expect(SCORING_FRAMEWORK_STATUS_CONFIG.inactiveClasses).toContain('brandDarkBlue');
  });
});
