import { COUNTRY_CURRENCY, COUNTRY_DISPLAY_NAME } from '@core/data/bonus-configuration.data';
import type { BonusExportPayload, SheetConfig } from '@core/types/dashboard.types';

/** Display name of a country, for example "Ghana". Unknown countries are returned as given. */
export function bonusCountryName(country: string): string {
  return COUNTRY_DISPLAY_NAME[country.toUpperCase()] ?? country;
}

/** Display name with the currency the amounts are in, for example "Ghana (GHS)". */
export function bonusCountryLabel(country: string): string {
  const currency = COUNTRY_CURRENCY[country.toUpperCase()];
  const name = bonusCountryName(country);
  return currency ? `${name} (${currency})` : name;
}

const formatMaxAmount = (v: number): string => v.toLocaleString();

/**
 * The sheets (or sections) of a bonus expenditure export.
 *
 * Max Amount is money, and each country uses its own currency, so when every country is exported the
 * Max Amount table is split into one sheet per country instead of adding cedis to francs.
 */
export function buildBonusExportSheetConfigs(payload: BonusExportPayload): SheetConfig[] {
  const maxAmountSheets: SheetConfig[] = payload.maxAmountCountryDetails?.length
    ? payload.maxAmountCountryDetails.map((c) => ({
        sheetName: `Max Amount (${bonusCountryName(c.country)})`,
        sectionTitle: `Max Bonus Amount by Position. ${c.label}`,
        detail: c.detail,
        formatter: formatMaxAmount,
        country: c.label,
      }))
    : [
        {
          sheetName: 'Max Bonus Amount',
          sectionTitle: 'Max Bonus Amount by Position',
          detail: payload.maxAmountDetail,
          formatter: formatMaxAmount,
        },
      ];

  return [
    {
      sheetName: 'Headcount',
      sectionTitle: 'Headcount by Position',
      detail: payload.headcountDetail,
      formatter: (v) => String(Math.round(v)),
    },
    {
      sheetName: 'Bonus FTE',
      sectionTitle: 'Bonus FTE by Position',
      detail: payload.fteDetail,
      formatter: (v) => v.toFixed(1),
    },
    ...maxAmountSheets,
  ];
}
