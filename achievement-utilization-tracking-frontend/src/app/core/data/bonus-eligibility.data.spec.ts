import {
  DEFAULT_ELIGIBILITY_BADGE_CLASSES,
  ELIGIBILITY_BADGE_CLASSES,
  ELIGIBILITY_FILTER_OPTIONS,
  ELIGIBILITY_LABELS,
  ELIGIBILITY_NOT_SET_LABEL,
  ELIGIBILITY_ORDER,
} from './bonus-eligibility.data';
import { BONUS_ELIGIBILITY_LABELS, PROJECT_CATEGORY_BADGE_CONFIG } from './dashboard.data';

describe('bonus-eligibility.data', () => {
  describe('ELIGIBILITY_LABELS', () => {
    it('labels every value the backend can send', () => {
      expect(ELIGIBILITY_LABELS.CLIENT_BILLABLE).toBe('Client Billable');
      expect(ELIGIBILITY_LABELS.CLIENT_NON_BILLABLE).toBe('Client Non-Billable');
      expect(ELIGIBILITY_LABELS.INTERNAL_BILLABLE).toBe('Internal Billable');
      expect(ELIGIBILITY_LABELS.INTERNAL_NON_BILLABLE).toBe('Internal Non-Billable');
    });

    it('has a label for every status in the order list', () => {
      for (const status of ELIGIBILITY_ORDER) {
        expect(ELIGIBILITY_LABELS[status]).toBeTruthy();
      }
    });
  });

  describe('ELIGIBILITY_NOT_SET_LABEL', () => {
    it('is Not Set', () => {
      expect(ELIGIBILITY_NOT_SET_LABEL).toBe('Not Set');
    });
  });

  describe('ELIGIBILITY_FILTER_OPTIONS', () => {
    it('starts with an All option that has an empty value', () => {
      expect(ELIGIBILITY_FILTER_OPTIONS[0]).toEqual({ value: '', label: 'All' });
    });

    it('lists the four eligibility values in order', () => {
      expect(ELIGIBILITY_FILTER_OPTIONS.slice(1)).toEqual([
        { value: 'CLIENT_BILLABLE', label: 'Client Billable' },
        { value: 'CLIENT_NON_BILLABLE', label: 'Client Non-Billable' },
        { value: 'INTERNAL_BILLABLE', label: 'Internal Billable' },
        { value: 'INTERNAL_NON_BILLABLE', label: 'Internal Non-Billable' },
      ]);
    });
  });

  describe('ELIGIBILITY_BADGE_CLASSES', () => {
    it('gives billable and non-billable different styling', () => {
      expect(ELIGIBILITY_BADGE_CLASSES.CLIENT_BILLABLE).not.toBe(
        ELIGIBILITY_BADGE_CLASSES.CLIENT_NON_BILLABLE,
      );
      expect(ELIGIBILITY_BADGE_CLASSES.INTERNAL_BILLABLE).not.toBe(
        ELIGIBILITY_BADGE_CLASSES.INTERNAL_NON_BILLABLE,
      );
    });

    it('has a grey default for a score row with no eligibility', () => {
      expect(DEFAULT_ELIGIBILITY_BADGE_CLASSES).toContain('brandGray');
    });
  });

  describe('dashboard project categories', () => {
    it('keeps the dashboard labels independent of the score eligibility values', () => {
      expect(BONUS_ELIGIBILITY_LABELS['CLIENT']).toBe('Client Billable');
      expect(BONUS_ELIGIBILITY_LABELS['CLIENT_NON_BILLABLE']).toBe('Client Non-Billable');
      expect(BONUS_ELIGIBILITY_LABELS['INTERNAL_APPROVED']).toBe('Internal Approved');
      expect(Object.keys(ELIGIBILITY_LABELS)).not.toContain('INTERNAL_APPROVED');
    });

    it('builds the dashboard badge config from the dashboard labels', () => {
      expect(PROJECT_CATEGORY_BADGE_CONFIG['CLIENT'].label).toBe(
        BONUS_ELIGIBILITY_LABELS['CLIENT'],
      );
      expect(PROJECT_CATEGORY_BADGE_CONFIG['CLIENT_NON_BILLABLE'].label).toBe(
        BONUS_ELIGIBILITY_LABELS['CLIENT_NON_BILLABLE'],
      );
    });
  });
});
