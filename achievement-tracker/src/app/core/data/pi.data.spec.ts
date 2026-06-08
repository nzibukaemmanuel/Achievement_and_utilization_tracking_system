import { PI_STATUS_LABELS, STATUS_OPTIONS, TABS, PROJECT_SCORE_METRICS } from './pi.data';

describe('pi.data', () => {
  // ── PI_STATUS_LABELS ─────────────────────────────────────────────────────────

  describe('PI_STATUS_LABELS', () => {
    it('maps ACTIVE to Active', () => {
      expect(PI_STATUS_LABELS['ACTIVE']).toBe('Active');
    });

    it('maps UPCOMING to Upcoming', () => {
      expect(PI_STATUS_LABELS['UPCOMING']).toBe('Upcoming');
    });

    it('maps COMPUTING to Computing', () => {
      expect(PI_STATUS_LABELS['COMPUTING']).toBe('Computing');
    });

    it('maps FINALIZED to Finalized', () => {
      expect(PI_STATUS_LABELS['FINALIZED']).toBe('Finalized');
    });

    it('has exactly 5 entries', () => {
      expect(Object.keys(PI_STATUS_LABELS)).toHaveLength(5);
    });
  });

  // ── STATUS_OPTIONS ────────────────────────────────────────────────────────────

  describe('STATUS_OPTIONS', () => {
    it('has 6 options (All + 5 statuses)', () => {
      expect(STATUS_OPTIONS).toHaveLength(6);
    });

    it('first option is the "All" catch-all with empty value', () => {
      expect(STATUS_OPTIONS[0]).toEqual({ value: '', label: 'All' });
    });

    it('contains an Active option', () => {
      expect(STATUS_OPTIONS).toContainEqual({ value: 'ACTIVE', label: 'Active' });
    });

    it('contains an Upcoming option', () => {
      expect(STATUS_OPTIONS).toContainEqual({ value: 'UPCOMING', label: 'Upcoming' });
    });

    it('contains a Computing option', () => {
      expect(STATUS_OPTIONS).toContainEqual({ value: 'COMPUTING', label: 'Computing' });
    });

    it('contains a Finalized option', () => {
      expect(STATUS_OPTIONS).toContainEqual({ value: 'FINALIZED', label: 'Finalized' });
    });
  });

  // ── TABS ──────────────────────────────────────────────────────────────────────

  describe('TABS', () => {
    it('has 3 tabs', () => {
      expect(TABS).toHaveLength(3);
    });

    it('first tab is overview', () => {
      expect(TABS[0]).toEqual({ value: 'overview', label: 'Overview' });
    });

    it('second tab is projects', () => {
      expect(TABS[1]).toEqual({ value: 'projects', label: 'Projects' });
    });

    it('third tab is project-scores', () => {
      expect(TABS[2]).toEqual({ value: 'project-scores', label: 'Project Scores' });
    });
  });

  // ── PROJECT_SCORE_METRICS ─────────────────────────────────────────────────────

  describe('PROJECT_SCORE_METRICS', () => {
    it('has 7 metrics', () => {
      expect(PROJECT_SCORE_METRICS).toHaveLength(7);
    });

    it('contains PI Objectives metric', () => {
      expect(PROJECT_SCORE_METRICS).toContainEqual({ id: 'pi-objectives', name: 'PI Objectives' });
    });

    it('contains Operational Stability metric', () => {
      expect(PROJECT_SCORE_METRICS).toContainEqual({
        id: 'operational-stability',
        name: 'Operational Stability',
      });
    });

    it('contains Target Achievement as the last metric', () => {
      const last = PROJECT_SCORE_METRICS.at(-1);
      expect(last).toEqual({ id: 'target-achievement', name: 'Target Achievement' });
    });

    it('all metrics have non-empty id and name', () => {
      for (const metric of PROJECT_SCORE_METRICS) {
        expect(metric.id).toBeTruthy();
        expect(metric.name).toBeTruthy();
      }
    });
  });
});
