import { Injectable } from '@angular/core';
import { saveAs } from 'file-saver';
import ExcelJS from 'exceljs';
import type { BonusExpenditureDetail } from '@core/types/dashboard.types';
import { SENIORITY_BADGE_CONFIG } from '@core/data/dashboard.data';
import type { SeniorityLevel } from '@core/types/seniority-level.types';

export type BonusExportFormat = 'excel' | 'csv';

export interface BonusExportPayload {
  piPeriodCode: string;
  country: string;
  headcountDetail: BonusExpenditureDetail;
  fteDetail: BonusExpenditureDetail;
  maxAmountDetail: BonusExpenditureDetail;
}

interface SheetConfig {
  sheetName: string;
  sectionTitle: string;
  detail: BonusExpenditureDetail;
  formatter: (v: number) => string;
}

@Injectable({ providedIn: 'root' })
export class BonusExpenditureExportService {
  private positionLabel(level: SeniorityLevel): string {
    return SENIORITY_BADGE_CONFIG[level]?.label ?? String(level);
  }

  private buildSheetConfigs(payload: BonusExportPayload): SheetConfig[] {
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

  private baseFilename(payload: BonusExportPayload): string {
    const pi = payload.piPeriodCode.replace(/\s+/g, '-');
    const country = payload.country.replace(/\s+/g, '-');
    return `bonus-expenditure-${pi}-${country}`;
  }

  public async exportAsExcel(payload: BonusExportPayload): Promise<void> {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'Achievement Tracker';

    const generatedAt = new Date().toLocaleString();
    const configs = this.buildSheetConfigs(payload);

    for (const config of configs) {
      const ws = wb.addWorksheet(config.sheetName);
      const { detail, formatter } = config;
      const colHeaders = ['Project Type', 'Position', ...detail.monthHeaders, 'PI TOTAL'];

      // Metadata
      const titleRow = ws.addRow([config.sectionTitle]);
      titleRow.font = { bold: true, size: 13 };
      ws.addRow([`PI Period: ${payload.piPeriodCode}`]);
      ws.addRow([`Country: ${payload.country}`]);
      ws.addRow([`Generated: ${generatedAt}`]);
      ws.addRow([]);

      // Header row
      const headerRow = ws.addRow(colHeaders);
      headerRow.font = { bold: true };
      headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE8ECF4' },
      };

      // Data rows
      for (const group of detail.groups) {
        // Project type group header
        const groupRow = ws.addRow([
          group.categoryLabel,
          '',
          ...detail.monthHeaders.map(() => ''),
          '',
        ]);
        groupRow.font = { bold: true, italic: true };
        groupRow.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF5F7FA' },
        };

        // Position rows
        for (const row of group.rows) {
          ws.addRow([
            '',
            this.positionLabel(row.level),
            ...row.counts.map(formatter),
            formatter(row.piTotal),
          ]);
        }

        // Subtotal row
        const subtotalRow = ws.addRow([
          'Subtotal',
          '',
          ...group.subtotalCounts.map(formatter),
          formatter(group.subtotalPiTotal),
        ]);
        subtotalRow.font = { bold: true };
        subtotalRow.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFEEF0F6' },
        };
      }

      // Grand total row
      const grandRow = ws.addRow([
        'Grand Total',
        '',
        ...detail.grandTotalCounts.map(formatter),
        formatter(detail.grandTotalPiTotal),
      ]);
      grandRow.font = { bold: true };
      grandRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD8DEEE' },
      };

      // Column widths
      ws.getColumn(1).width = 22;
      ws.getColumn(2).width = 16;
      for (let i = 3; i <= colHeaders.length; i++) {
        ws.getColumn(i).width = 12;
      }
    }

    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    saveAs(blob, `${this.baseFilename(payload)}.xlsx`);
  }

  public exportAsCsv(payload: BonusExportPayload): void {
    const generatedAt = new Date().toLocaleString();
    const configs = this.buildSheetConfigs(payload);
    const lines: string[] = [];

    const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

    for (let i = 0; i < configs.length; i++) {
      if (i > 0) lines.push('', '');
      const { detail, formatter, sectionTitle } = configs[i];
      const colHeaders = ['Project Type', 'Position', ...detail.monthHeaders, 'PI TOTAL'];

      lines.push(escape(sectionTitle));
      lines.push(`${escape('PI Period')},${escape(payload.piPeriodCode)}`);
      lines.push(`${escape('Country')},${escape(payload.country)}`);
      lines.push(`${escape('Generated')},${escape(generatedAt)}`);
      lines.push('');
      lines.push(colHeaders.map(escape).join(','));

      for (const group of detail.groups) {
        lines.push([escape(group.categoryLabel), ...colHeaders.slice(1).map(() => '""')].join(','));

        for (const row of group.rows) {
          lines.push(
            [
              '""',
              escape(this.positionLabel(row.level)),
              ...row.counts.map((v) => escape(formatter(v))),
              escape(formatter(row.piTotal)),
            ].join(','),
          );
        }

        lines.push(
          [
            escape('Subtotal'),
            '""',
            ...group.subtotalCounts.map((v) => escape(formatter(v))),
            escape(formatter(group.subtotalPiTotal)),
          ].join(','),
        );
      }

      lines.push(
        [
          escape('Grand Total'),
          '""',
          ...detail.grandTotalCounts.map((v) => escape(formatter(v))),
          escape(formatter(detail.grandTotalPiTotal)),
        ].join(','),
      );
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, `${this.baseFilename(payload)}.csv`);
  }
}
