import type { BonusExportPayload, SheetConfig } from '@core/types/dashboard.types';

export function buildBonusExportSheetConfigs(payload: BonusExportPayload): SheetConfig[] {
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
    {
      sheetName: 'Max Bonus Amount',
      sectionTitle: 'Max Bonus Amount by Position',
      detail: payload.maxAmountDetail,
      formatter: (v) => v.toLocaleString(),
    },
  ];
}
