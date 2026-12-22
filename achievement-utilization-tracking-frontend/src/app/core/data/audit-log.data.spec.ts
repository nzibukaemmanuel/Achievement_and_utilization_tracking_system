import {
  ACTION_LABELS,
  ACTION_BADGE_STYLES,
  ENTITY_TYPE_LABELS,
  ACTION_OPTIONS,
  ENTITY_TYPE_OPTIONS,
} from './audit-log.data';

describe('audit-log.data', () => {
  describe('ACTION_LABELS', () => {
    it('has 9 entries', () => {
      expect(Object.keys(ACTION_LABELS)).toHaveLength(9);
    });

    it('maps CREATE to Create', () => {
      expect(ACTION_LABELS['CREATE']).toBe('Create');
    });

    it('maps UPDATE to Update', () => {
      expect(ACTION_LABELS['UPDATE']).toBe('Update');
    });

    it('maps DELETE to Delete', () => {
      expect(ACTION_LABELS['DELETE']).toBe('Delete');
    });

    it('maps APPROVE to Approve', () => {
      expect(ACTION_LABELS['APPROVE']).toBe('Approve');
    });

    it('maps COMPUTE to Compute', () => {
      expect(ACTION_LABELS['COMPUTE']).toBe('Compute');
    });

    it('maps INGEST to Ingest', () => {
      expect(ACTION_LABELS['INGEST']).toBe('Ingest');
    });

    it('maps REVERT to Revert', () => {
      expect(ACTION_LABELS['REVERT']).toBe('Revert');
    });

    it('maps ACCESS to Access', () => {
      expect(ACTION_LABELS['ACCESS']).toBe('Access');
    });

    it('maps NOTIFY to Notify', () => {
      expect(ACTION_LABELS['NOTIFY']).toBe('Notify');
    });

    it('every value is a non-empty string', () => {
      for (const label of Object.values(ACTION_LABELS)) {
        expect(label.length).toBeGreaterThan(0);
      }
    });
  });

  describe('ACTION_BADGE_STYLES', () => {
    it('has an entry for every action in ACTION_LABELS', () => {
      expect(Object.keys(ACTION_BADGE_STYLES)).toEqual(
        expect.arrayContaining(Object.keys(ACTION_LABELS)),
      );
    });

    it('CREATE style includes success colour tokens', () => {
      expect(ACTION_BADGE_STYLES['CREATE']).toContain('brandSuccess');
    });

    it('DELETE style includes error colour tokens', () => {
      expect(ACTION_BADGE_STYLES['DELETE']).toContain('brandError');
    });

    it('INGEST style includes warning colour tokens', () => {
      expect(ACTION_BADGE_STYLES['INGEST']).toContain('brandWarning');
    });

    it('every entry is a non-empty string', () => {
      for (const style of Object.values(ACTION_BADGE_STYLES)) {
        expect(style.length).toBeGreaterThan(0);
      }
    });
  });

  describe('ENTITY_TYPE_LABELS', () => {
    it('has 26 entries', () => {
      expect(Object.keys(ENTITY_TYPE_LABELS)).toHaveLength(26);
    });

    it('maps RESOURCE_SYNC to Resource Sync', () => {
      expect(ENTITY_TYPE_LABELS['RESOURCE_SYNC']).toBe('Resource Sync');
    });

    it('maps the stability and ARM sync types to readable labels', () => {
      expect(ENTITY_TYPE_LABELS['OPERATIONAL_STABILITY_SYNC']).toBe('Operational Stability Sync');
      expect(ENTITY_TYPE_LABELS['ARM_SERVICE_SYNC']).toBe('ARM Service Sync');
    });

    it('maps SCORING_FRAMEWORK to Scoring Framework', () => {
      expect(ENTITY_TYPE_LABELS['SCORING_FRAMEWORK']).toBe('Scoring Framework');
    });

    it('maps USER to User', () => {
      expect(ENTITY_TYPE_LABELS['USER']).toBe('User');
    });

    it('every value is a non-empty string', () => {
      for (const label of Object.values(ENTITY_TYPE_LABELS)) {
        expect(label.length).toBeGreaterThan(0);
      }
    });
  });

  describe('ACTION_OPTIONS', () => {
    it('has 10 options (All + 9 actions)', () => {
      expect(ACTION_OPTIONS).toHaveLength(10);
    });

    it('first option is the catch-all with empty value', () => {
      expect(ACTION_OPTIONS[0]).toEqual({ value: '', label: 'All Actions' });
    });

    it('every option has a non-empty label', () => {
      for (const option of ACTION_OPTIONS) {
        expect(option.label.length).toBeGreaterThan(0);
      }
    });

    it('non-catch-all option values match ACTION_LABELS keys', () => {
      const actionKeys = Object.keys(ACTION_LABELS);
      for (const option of ACTION_OPTIONS.slice(1)) {
        expect(actionKeys).toContain(option.value);
      }
    });
  });

  describe('ENTITY_TYPE_OPTIONS', () => {
    it('has 27 options (All + 26 entity types)', () => {
      expect(ENTITY_TYPE_OPTIONS).toHaveLength(27);
    });

    it('first option is the catch-all with empty value', () => {
      expect(ENTITY_TYPE_OPTIONS[0]).toEqual({ value: '', label: 'All Entities' });
    });

    it('entity type options are derived from ENTITY_TYPE_LABELS', () => {
      for (const [value, label] of Object.entries(ENTITY_TYPE_LABELS)) {
        expect(ENTITY_TYPE_OPTIONS).toContainEqual({ value, label });
      }
    });

    it('every option has a non-empty label', () => {
      for (const option of ENTITY_TYPE_OPTIONS) {
        expect(option.label.length).toBeGreaterThan(0);
      }
    });
  });
});
