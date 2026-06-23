import { TemplateRef } from '@angular/core';
import type { BonusConfigEntry } from '@core/types/bonus-configuration.types';
import { SENIORITY_CODE_TO_LEVEL } from '@core/types/seniority-level.types';
import {
  BONUS_CONFIG_PAGE_SIZE,
  createBonusConfigColumns,
  getCurrencyCode,
  buildCountryOptions,
  countryTitle,
} from './bonus-configuration.data';

const noTpl = null as unknown as TemplateRef<{ $implicit: BonusConfigEntry }>;

describe('bonus-configuration.data', () => {
  describe('BONUS_CONFIG_PAGE_SIZE', () => {
    it('is 10', () => {
      expect(BONUS_CONFIG_PAGE_SIZE).toBe(10);
    });

    it('is a positive number', () => {
      expect(BONUS_CONFIG_PAGE_SIZE).toBeGreaterThan(0);
    });
  });

  describe('SENIORITY_CODE_TO_LEVEL', () => {
    it('maps SA to Senior Associate', () => {
      expect(SENIORITY_CODE_TO_LEVEL['SA']).toBe('Senior Associate');
    });

    it('maps EX to Expert', () => {
      expect(SENIORITY_CODE_TO_LEVEL['EX']).toBe('Expert');
    });

    it('maps AS to Associate', () => {
      expect(SENIORITY_CODE_TO_LEVEL['AS']).toBe('Associate');
    });

    it('maps JA to Junior Associate', () => {
      expect(SENIORITY_CODE_TO_LEVEL['JA']).toBe('Junior Associate');
    });

    it('maps PR to Principal', () => {
      expect(SENIORITY_CODE_TO_LEVEL['PR']).toBe('Principal');
    });

    it('every value is a non-empty string', () => {
      for (const name of Object.values(SENIORITY_CODE_TO_LEVEL)) {
        expect(name.length).toBeGreaterThan(0);
      }
    });
  });

  describe('getCurrencyCode', () => {
    it('returns empty string for null', () => {
      expect(getCurrencyCode(null)).toBe('');
    });

    it('returns GHS for GHANA', () => {
      expect(getCurrencyCode('GHANA')).toBe('GHS');
    });

    it('is case-insensitive', () => {
      expect(getCurrencyCode('ghana')).toBe('GHS');
    });

    it('returns empty string for an unknown country', () => {
      expect(getCurrencyCode('MARS')).toBe('');
    });
  });

  describe('countryTitle', () => {
    it('includes currency code when known', () => {
      expect(countryTitle('GHANA')).toBe('GHANA- GHS');
    });

    it('returns just the uppercased name when no currency is mapped', () => {
      expect(countryTitle('MARS')).toBe('MARS');
    });
  });

  describe('buildCountryOptions', () => {
    const makeEntry = (country: string | null): BonusConfigEntry => ({
      id: '1',
      name: 'Expert',
      country,
      clientBillableAmt: null,
      clientNonBillableAmt: null,
      internalApprovedAmt: null,
    });

    it('always starts with the All Countries option', () => {
      const options = buildCountryOptions([]);
      expect(options[0]).toEqual({ value: '', label: 'All Countries' });
    });

    it('adds one option per unique country', () => {
      const options = buildCountryOptions([makeEntry('GHANA'), makeEntry('RWANDA')]);
      expect(options).toHaveLength(3);
    });

    it('uses display name when available', () => {
      const options = buildCountryOptions([makeEntry('GHANA')]);
      expect(options[1]).toEqual({ value: 'GHANA', label: 'Ghana' });
    });

    it('falls back to the raw key when display name is missing', () => {
      const options = buildCountryOptions([makeEntry('MARS')]);
      expect(options[1]).toEqual({ value: 'MARS', label: 'MARS' });
    });

    it('deduplicates entries with the same country', () => {
      const options = buildCountryOptions([makeEntry('GHANA'), makeEntry('ghana')]);
      expect(options).toHaveLength(2);
    });

    it('filters out null country entries', () => {
      const options = buildCountryOptions([makeEntry(null)]);
      expect(options).toHaveLength(1);
    });
  });

  describe('createBonusConfigColumns', () => {
    it('returns 4 columns', () => {
      const columns = createBonusConfigColumns(noTpl, noTpl, noTpl);
      expect(columns).toHaveLength(4);
    });

    it('first column header is Position', () => {
      const [first] = createBonusConfigColumns(noTpl, noTpl, noTpl);
      expect(first.header).toBe('Position');
    });

    it('second column header is Client Billable', () => {
      const [, second] = createBonusConfigColumns(noTpl, noTpl, noTpl);
      expect(second.header).toBe('Client Billable');
    });

    it('third column header is Client Non-Billable', () => {
      const [, , third] = createBonusConfigColumns(noTpl, noTpl, noTpl);
      expect(third.header).toBe('Client Non-Billable');
    });

    it('fourth column header is Internal Approved', () => {
      const [, , , fourth] = createBonusConfigColumns(noTpl, noTpl, noTpl);
      expect(fourth.header).toBe('Internal Approved');
    });

    it('Position column cell accessor returns entry name', () => {
      const [position] = createBonusConfigColumns(noTpl, noTpl, noTpl);
      const entry = {
        id: '1',
        name: 'Expert',
        country: null,
        clientBillableAmt: null,
        clientNonBillableAmt: null,
        internalApprovedAmt: null,
      };
      expect((position as { cell: (e: BonusConfigEntry) => string }).cell(entry)).toBe('Expert');
    });
  });
});
