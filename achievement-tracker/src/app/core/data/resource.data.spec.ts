import {
  RESOURCE_PAGE_TABS,
  BONUS_ELIGIBILITY_FROM_BACKEND,
  BONUS_ELIGIBILITY_TO_BACKEND,
  PROJECT_TYPE_FILTER_OPTIONS,
  POSITION_FILTER_OPTIONS,
} from './resource.data';

describe('resource.data', () => {
  // ── RESOURCE_PAGE_TABS ────────────────────────────────────────────────────────

  describe('RESOURCE_PAGE_TABS', () => {
    it('has 4 tabs', () => {
      expect(RESOURCE_PAGE_TABS).toHaveLength(4);
    });

    it('first tab is projects', () => {
      expect(RESOURCE_PAGE_TABS[0]).toEqual({ id: 'projects', label: 'Projects' });
    });

    it('second tab is clock-it', () => {
      expect(RESOURCE_PAGE_TABS[1]).toEqual({ id: 'clock-it', label: 'Clock-IT Data' });
    });

    it('third tab is employees', () => {
      expect(RESOURCE_PAGE_TABS[2]).toEqual({ id: 'employees', label: 'Employees' });
    });

    it('fourth tab is sonar-projects', () => {
      expect(RESOURCE_PAGE_TABS[3]).toEqual({ id: 'sonar-projects', label: 'Sonar Projects' });
    });
  });

  // ── BONUS_ELIGIBILITY_FROM_BACKEND ────────────────────────────────────────────

  describe('BONUS_ELIGIBILITY_FROM_BACKEND', () => {
    it('maps CLIENT to Client', () => {
      expect(BONUS_ELIGIBILITY_FROM_BACKEND['CLIENT']).toBe('Client');
    });

    it('maps INTERNAL_APPROVED to Internal Approved', () => {
      expect(BONUS_ELIGIBILITY_FROM_BACKEND['INTERNAL_APPROVED']).toBe('Internal Approved');
    });

    it('maps CLIENT_NON_BILLABLE to Client Non-Billable', () => {
      expect(BONUS_ELIGIBILITY_FROM_BACKEND['CLIENT_NON_BILLABLE']).toBe('Client Non-Billable');
    });

    it('has exactly 3 entries', () => {
      expect(Object.keys(BONUS_ELIGIBILITY_FROM_BACKEND)).toHaveLength(3);
    });
  });

  // ── BONUS_ELIGIBILITY_TO_BACKEND ──────────────────────────────────────────────

  describe('BONUS_ELIGIBILITY_TO_BACKEND', () => {
    it('maps Client to CLIENT', () => {
      expect(BONUS_ELIGIBILITY_TO_BACKEND['Client']).toBe('CLIENT');
    });

    it('maps Internal Approved to INTERNAL_APPROVED', () => {
      expect(BONUS_ELIGIBILITY_TO_BACKEND['Internal Approved']).toBe('INTERNAL_APPROVED');
    });

    it('maps Client Non-Billable to CLIENT_NON_BILLABLE', () => {
      expect(BONUS_ELIGIBILITY_TO_BACKEND['Client Non-Billable']).toBe('CLIENT_NON_BILLABLE');
    });

    it('round-trips correctly from frontend to backend and back', () => {
      const frontend = 'Internal Approved' as const;
      const backend = BONUS_ELIGIBILITY_TO_BACKEND[frontend];
      expect(BONUS_ELIGIBILITY_FROM_BACKEND[backend]).toBe(frontend);
    });

    it('has exactly 3 entries', () => {
      expect(Object.keys(BONUS_ELIGIBILITY_TO_BACKEND)).toHaveLength(3);
    });
  });

  // ── PROJECT_TYPE_FILTER_OPTIONS ───────────────────────────────────────────────

  describe('PROJECT_TYPE_FILTER_OPTIONS', () => {
    it('has 3 options', () => {
      expect(PROJECT_TYPE_FILTER_OPTIONS).toHaveLength(3);
    });

    it('first option is the "All Types" catch-all with empty value', () => {
      expect(PROJECT_TYPE_FILTER_OPTIONS[0]).toEqual({ value: '', label: 'All Types' });
    });

    it('contains a Client option', () => {
      expect(PROJECT_TYPE_FILTER_OPTIONS).toContainEqual({ value: 'Client', label: 'Client' });
    });

    it('contains an Internal option', () => {
      expect(PROJECT_TYPE_FILTER_OPTIONS).toContainEqual({
        value: 'Internal',
        label: 'Internal',
      });
    });
  });

  // ── POSITION_FILTER_OPTIONS ───────────────────────────────────────────────────

  describe('POSITION_FILTER_OPTIONS', () => {
    it('has 6 options (All + 5 seniority levels)', () => {
      expect(POSITION_FILTER_OPTIONS).toHaveLength(6);
    });

    it('first option is the "All positions" catch-all with empty value', () => {
      expect(POSITION_FILTER_OPTIONS[0]).toEqual({ value: '', label: 'All positions' });
    });

    it('contains Expert option', () => {
      expect(POSITION_FILTER_OPTIONS).toContainEqual({ value: 'Expert', label: 'Expert' });
    });

    it('contains Senior Associate option', () => {
      expect(POSITION_FILTER_OPTIONS).toContainEqual({
        value: 'Senior Associate',
        label: 'Senior Associate',
      });
    });

    it('contains Principal option', () => {
      expect(POSITION_FILTER_OPTIONS).toContainEqual({
        value: 'Principal',
        label: 'Principal',
      });
    });

    it('contains Junior Associate option', () => {
      expect(POSITION_FILTER_OPTIONS).toContainEqual({
        value: 'Junior Associate',
        label: 'Junior Associate',
      });
    });

    it('all options have non-empty label', () => {
      for (const option of POSITION_FILTER_OPTIONS) {
        expect(option.label).toBeTruthy();
      }
    });
  });
});
