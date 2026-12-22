import type { TemplateRef } from '@angular/core';
import type { TableColumn } from '@core/types/table.types';
import type { BonusConfigEntry } from '@core/types/bonus-configuration.types';
import type { FilterOption } from '@core/types/filter-option.types';

export const BONUS_CONFIG_PAGE_SIZE = 10;

export const COUNTRY_CURRENCY: Record<string, string> = {
  GHANA: 'GHS',
  RWANDA: 'RF',
};

export const COUNTRY_DISPLAY_NAME: Record<string, string> = {
  GHANA: 'Ghana',
  RWANDA: 'Rwanda',
};

export function getCurrencyCode(country: string | null): string {
  if (!country) return '';
  return COUNTRY_CURRENCY[country.toUpperCase()] ?? '';
}

export function countryTitle(country: string): string {
  const key = country.toUpperCase();
  const currency = COUNTRY_CURRENCY[key];
  const label = (COUNTRY_DISPLAY_NAME[key] ?? country).toUpperCase();
  return currency ? `${label}- ${currency}` : label;
}

const KNOWN_COUNTRIES: readonly string[] = ['GHANA', 'RWANDA'];

function extraCountriesFrom(entries: BonusConfigEntry[]): string[] {
  return [
    ...new Set(
      entries
        .map((e) => e.country?.toUpperCase() ?? 'UNKNOWN')
        .filter((c) => !KNOWN_COUNTRIES.includes(c)),
    ),
  ].sort((a, b) => a.localeCompare(b));
}

export function buildCountryOptions(entries: BonusConfigEntry[]): FilterOption[] {
  const countries = [...KNOWN_COUNTRIES, ...extraCountriesFrom(entries)];
  return [
    { value: '', label: 'All Countries' },
    ...countries.map((c) => ({ value: c, label: COUNTRY_DISPLAY_NAME[c] ?? c })),
  ];
}

export function groupEntriesByCountry(
  entries: BonusConfigEntry[],
  selected: string,
): { country: string; entries: BonusConfigEntry[] }[] {
  const countryMap = new Map<string, BonusConfigEntry[]>();
  for (const country of KNOWN_COUNTRIES) countryMap.set(country, []);
  for (const e of entries) {
    const key = e.country?.toUpperCase() ?? 'UNKNOWN';
    if (!countryMap.has(key)) countryMap.set(key, []);
    countryMap.get(key)!.push(e);
  }
  const allKeys = [...KNOWN_COUNTRIES, ...extraCountriesFrom(entries)];
  const visibleKeys = selected ? allKeys.filter((k) => k === selected) : allKeys;
  return visibleKeys.map((country) => ({ country, entries: countryMap.get(country) ?? [] }));
}

export function createBonusConfigColumns(
  billableCellTpl: TemplateRef<{ $implicit: BonusConfigEntry }>,
  nonBillableCellTpl: TemplateRef<{ $implicit: BonusConfigEntry }>,
  internalCellTpl: TemplateRef<{ $implicit: BonusConfigEntry }>,
  eligibilityCellTpl: TemplateRef<{ $implicit: BonusConfigEntry }>,
): TableColumn<BonusConfigEntry>[] {
  return [
    { kind: 'text', header: 'Position', cell: (e) => e.name, colWidth: 'w-1/5' },
    {
      kind: 'template',
      header: 'Client Billable',
      templateRef: billableCellTpl,
      colWidth: 'w-1/5',
    },
    {
      kind: 'template',
      header: 'Client Non-Billable',
      templateRef: nonBillableCellTpl,
      colWidth: 'w-1/5',
    },
    {
      kind: 'template',
      header: 'Internal Approved',
      templateRef: internalCellTpl,
      colWidth: 'w-1/5',
    },
    {
      kind: 'template',
      header: 'Bonus Eligible',
      templateRef: eligibilityCellTpl,
      colWidth: 'w-1/5',
    },
  ];
}
