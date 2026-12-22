import {
  bonusCountryLabel,
  bonusCountryName,
  buildBonusExportSheetConfigs,
} from './bonus-expenditure.data';
import type { BonusExpenditureDetail, BonusExportPayload } from '@core/types/dashboard.types';

const makeDetail = (total: number): BonusExpenditureDetail => ({
  monthHeaders: ['JUN'],
  groups: [],
  grandTotalCounts: [total],
  grandTotalPiTotal: total,
});

const makePayload = (overrides: Partial<BonusExportPayload> = {}): BonusExportPayload => ({
  periodKind: 'BP',
  periodCode: 'BP-26.3',
  period: 'Jun - Aug',
  country: 'All Countries',
  headcountDetail: makeDetail(1),
  fteDetail: makeDetail(2),
  maxAmountDetail: makeDetail(75750),
  ...overrides,
});

describe('bonusCountryName / bonusCountryLabel', () => {
  it('returns the display name of a known country', () => {
    expect(bonusCountryName('GHANA')).toBe('Ghana');
    expect(bonusCountryName('rwanda')).toBe('Rwanda');
  });

  it('returns an unknown country as given', () => {
    expect(bonusCountryName('Kenya')).toBe('Kenya');
  });

  it('adds the currency code to the label', () => {
    expect(bonusCountryLabel('GHANA')).toBe('Ghana (GHS)');
    expect(bonusCountryLabel('RWANDA')).toBe('Rwanda (RF)');
  });

  it('has no currency suffix for an unknown country', () => {
    expect(bonusCountryLabel('Kenya')).toBe('Kenya');
  });
});

describe('buildBonusExportSheetConfigs', () => {
  it('returns Headcount, Bonus FTE and one Max Bonus Amount sheet for a single country', () => {
    const configs = buildBonusExportSheetConfigs(makePayload({ country: 'Ghana' }));
    expect(configs.map((c) => c.sheetName)).toEqual(['Headcount', 'Bonus FTE', 'Max Bonus Amount']);
    expect(configs[2].detail.grandTotalPiTotal).toBe(75750);
    expect(configs[2].country).toBeUndefined();
  });

  it('keeps the combined Max Bonus Amount sheet when the country details are empty', () => {
    const configs = buildBonusExportSheetConfigs(makePayload({ maxAmountCountryDetails: [] }));
    expect(configs.map((c) => c.sheetName)).toEqual(['Headcount', 'Bonus FTE', 'Max Bonus Amount']);
  });

  it('splits Max Amount into one sheet per country instead of adding the currencies', () => {
    const configs = buildBonusExportSheetConfigs(
      makePayload({
        maxAmountCountryDetails: [
          { country: 'GHANA', label: 'Ghana (GHS)', detail: makeDetail(750) },
          { country: 'RWANDA', label: 'Rwanda (RF)', detail: makeDetail(75000) },
        ],
      }),
    );

    expect(configs.map((c) => c.sheetName)).toEqual([
      'Headcount',
      'Bonus FTE',
      'Max Amount (Ghana)',
      'Max Amount (Rwanda)',
    ]);
    expect(configs[2].detail.grandTotalPiTotal).toBe(750);
    expect(configs[3].detail.grandTotalPiTotal).toBe(75000);
    expect(configs.some((c) => c.detail.grandTotalPiTotal === 75750)).toBe(false);
  });

  it('labels each country sheet with its country and currency', () => {
    const configs = buildBonusExportSheetConfigs(
      makePayload({
        maxAmountCountryDetails: [
          { country: 'GHANA', label: 'Ghana (GHS)', detail: makeDetail(750) },
        ],
      }),
    );
    expect(configs[2].sectionTitle).toBe('Max Bonus Amount by Position. Ghana (GHS)');
    expect(configs[2].country).toBe('Ghana (GHS)');
  });

  it('leaves the headcount and FTE sheets as one combined table', () => {
    const configs = buildBonusExportSheetConfigs(
      makePayload({
        maxAmountCountryDetails: [
          { country: 'GHANA', label: 'Ghana (GHS)', detail: makeDetail(750) },
        ],
      }),
    );
    expect(configs[0].country).toBeUndefined();
    expect(configs[1].country).toBeUndefined();
  });

  it('formats Max Amount values with thousands separators', () => {
    const [, , max] = buildBonusExportSheetConfigs(makePayload());
    expect(max.formatter(75750)).toBe((75750).toLocaleString());
  });
});
