import { TemplateRef } from '@angular/core';
import type { BonusConfigEntry } from '@core/types/bonus-configuration.types';
import { SENIORITY_CODE_TO_LEVEL } from '@core/types/seniority-level.types';
import { BONUS_CONFIG_PAGE_SIZE, createBonusConfigColumns } from './bonus-configuration.data';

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
