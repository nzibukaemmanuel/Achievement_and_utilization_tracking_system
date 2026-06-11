import type { ScoringFramework } from '@core/types/configuration.types';
import {
  CONFIGURATION_TABS,
  CONFIGURATIONS_FILTER_OPTIONS,
  FRAMEWORK_COLUMNS,
  SCORING_FRAMEWORK_COLUMNS,
  SCORING_FRAMEWORK_STATUS_CONFIG,
} from './configurations.data';

type CellCol = { cell: (f: ScoringFramework) => string };

describe('configurations.data', () => {
  describe('CONFIGURATION_TABS', () => {
    it('has 4 tabs', () => {
      expect(CONFIGURATION_TABS).toHaveLength(4);
    });

    it('first tab is Scoring Frameworks', () => {
      expect(CONFIGURATION_TABS[0]).toEqual({
        label: 'Scoring Frameworks',
        route: 'scoring-frameworks',
      });
    });

    it('includes Bonus Configuration tab', () => {
      expect(CONFIGURATION_TABS).toContainEqual({
        label: 'Bonus Configuration',
        route: 'bonus-configuration',
      });
    });

    it('includes Audit Log tab', () => {
      expect(CONFIGURATION_TABS).toContainEqual({ label: 'Audit Log', route: 'audit-log' });
    });

    it('includes Role Management tab', () => {
      expect(CONFIGURATION_TABS).toContainEqual({
        label: 'Role Management',
        route: 'role-management',
      });
    });

    it('every tab has a non-empty label and route', () => {
      for (const tab of CONFIGURATION_TABS) {
        expect(tab.label.length).toBeGreaterThan(0);
        expect(tab.route.length).toBeGreaterThan(0);
      }
    });
  });

  describe('CONFIGURATIONS_FILTER_OPTIONS', () => {
    it('has 3 options', () => {
      expect(CONFIGURATIONS_FILTER_OPTIONS).toHaveLength(3);
    });

    it('first option is the catch-all with empty value', () => {
      expect(CONFIGURATIONS_FILTER_OPTIONS[0]).toEqual({ value: '', label: 'All' });
    });

    it('contains Active option', () => {
      expect(CONFIGURATIONS_FILTER_OPTIONS).toContainEqual({ value: 'Active', label: 'Active' });
    });

    it('contains Deactivated option', () => {
      expect(CONFIGURATIONS_FILTER_OPTIONS).toContainEqual({
        value: 'Deactivated',
        label: 'Deactivated',
      });
    });
  });

  describe('FRAMEWORK_COLUMNS', () => {
    it('has 9 columns', () => {
      expect(FRAMEWORK_COLUMNS).toHaveLength(9);
    });

    it('all columns start as visible', () => {
      for (const col of FRAMEWORK_COLUMNS) {
        expect(col.visible).toBe(true);
      }
    });

    it('every column has a non-empty id and name', () => {
      for (const col of FRAMEWORK_COLUMNS) {
        expect(col.id.length).toBeGreaterThan(0);
        expect(col.name.length).toBeGreaterThan(0);
      }
    });

    it('first column is PI Objectives', () => {
      expect(FRAMEWORK_COLUMNS[0]).toEqual({
        id: 'pi-objectives',
        name: 'PI Objectives',
        visible: true,
      });
    });
  });

  describe('SCORING_FRAMEWORK_COLUMNS', () => {
    it('has 3 columns', () => {
      expect(SCORING_FRAMEWORK_COLUMNS).toHaveLength(3);
    });

    it('column headers are Scoring Framework, Created At, Created By', () => {
      expect(SCORING_FRAMEWORK_COLUMNS.map((c) => c.header)).toEqual([
        'Scoring Framework',
        'Created At',
        'Created By',
      ]);
    });

    it('cell accessors return the correct field values', () => {
      const framework = {
        id: '1',
        name: 'Platform',
        createdAt: '2024-01-01',
        createdBy: 'Alice',
        status: 'Active' as const,
        weights: {},
      } satisfies ScoringFramework;
      expect((SCORING_FRAMEWORK_COLUMNS[0] as CellCol).cell(framework)).toBe('Platform');
      expect((SCORING_FRAMEWORK_COLUMNS[1] as CellCol).cell(framework)).toBe('2024-01-01');
      expect((SCORING_FRAMEWORK_COLUMNS[2] as CellCol).cell(framework)).toBe('Alice');
    });
  });

  describe('SCORING_FRAMEWORK_STATUS_CONFIG', () => {
    it('activeValue is Active', () => {
      expect(SCORING_FRAMEWORK_STATUS_CONFIG.activeValue).toBe('Active');
    });

    it('value accessor returns the framework status field', () => {
      const framework = {
        id: '1',
        name: 'Legacy',
        createdAt: '2024-01-01',
        createdBy: 'Bob',
        status: 'Deactivated' as const,
        weights: {},
      } satisfies ScoringFramework;
      expect(SCORING_FRAMEWORK_STATUS_CONFIG.value(framework)).toBe('Deactivated');
    });

    it('activeClasses contains green colour tokens', () => {
      expect(SCORING_FRAMEWORK_STATUS_CONFIG.activeClasses).toContain('green');
    });

    it('inactiveClasses is a non-empty string', () => {
      expect(SCORING_FRAMEWORK_STATUS_CONFIG.inactiveClasses?.length).toBeGreaterThan(0);
    });
  });
});
