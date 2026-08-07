import { Injectable } from '@angular/core';
import { saveAs } from 'file-saver';
import ExcelJS from 'exceljs';
import jsPDF, { type jsPDFOptions } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { BonusExportPayload } from '@core/types/dashboard.types';
import { SENIORITY_BADGE_CONFIG } from '@core/data/dashboard.data';
import { buildBonusExportSheetConfigs } from '@core/data/bonus-expenditure.data';
import type { SeniorityLevel } from '@core/types/seniority-level.types';

@Injectable({ providedIn: 'root' })
export class BonusExpenditureExportService {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  public createWorkbook(): ExcelJS.Workbook {
    return new ExcelJS.Workbook();
  }

  public createPdf(opts?: jsPDFOptions): jsPDF {
    return new jsPDF(opts);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  public runAutoTable(doc: jsPDF, opts: Parameters<typeof autoTable>[1]): void {
    autoTable(doc, opts);
  }

  public saveFile(blob: Blob, filename: string): void {
    saveAs(blob, filename);
  }

  // ── Private helpers ────────────────────────────────────────────────────────

  private positionLabel(level: SeniorityLevel): string {
    return SENIORITY_BADGE_CONFIG[level]?.label ?? String(level);
  }

  private baseFilename(payload: BonusExportPayload): string {
    const period = payload.periodCode.replace(/\s+/g, '-');
    const country = payload.country.replace(/\s+/g, '-');
    return `bonus-expenditure-${period}-${country}`;
  }

  private periodLabel(payload: BonusExportPayload): string {
    return payload.periodKind === 'PI' ? 'PI Period' : 'Bonus Period';
  }

  private totalHeader(payload: BonusExportPayload): string {
    return payload.periodKind === 'PI' ? 'PI TOTAL' : 'BP TOTAL';
  }

  public async exportAsExcel(payload: BonusExportPayload): Promise<void> {
    const wb = this.createWorkbook();
    wb.creator = 'Achievement Tracker';

    const generatedAt = new Date().toLocaleString();
    const configs = buildBonusExportSheetConfigs(payload);

    for (const config of configs) {
      const ws = wb.addWorksheet(config.sheetName);
      const { detail, formatter } = config;
      const colHeaders = [
        'Project Type',
        'Position',
        ...detail.monthHeaders,
        this.totalHeader(payload),
      ];

      const reportTitleRow = ws.addRow(['Bonus Expenditure Report']);
      reportTitleRow.font = { bold: true, size: 16 };
      const titleRow = ws.addRow([config.sectionTitle]);
      titleRow.font = { bold: true, size: 13 };
      ws.addRow([`${this.periodLabel(payload)}: ${payload.periodCode} (${payload.period})`]);
      ws.addRow([`Country: ${payload.country}`]);
      ws.addRow([`Generated: ${generatedAt}`]);
      ws.addRow([]);

      const headerRow = ws.addRow(colHeaders);
      headerRow.font = { bold: true };
      headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8ECF4' } };

      for (const group of detail.groups) {
        const groupRow = ws.addRow([
          group.categoryLabel,
          '',
          ...detail.monthHeaders.map(() => ''),
          '',
        ]);
        groupRow.font = { bold: true, italic: true };
        groupRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F7FA' } };

        for (const row of group.rows) {
          ws.addRow([
            '',
            this.positionLabel(row.level),
            ...row.counts.map(formatter),
            formatter(row.piTotal),
          ]);
        }

        const subtotalRow = ws.addRow([
          'Subtotal',
          '',
          ...group.subtotalCounts.map(formatter),
          formatter(group.subtotalPiTotal),
        ]);
        subtotalRow.font = { bold: true };
        subtotalRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEF0F6' } };
      }

      const grandRow = ws.addRow([
        'Grand Total',
        '',
        ...detail.grandTotalCounts.map(formatter),
        formatter(detail.grandTotalPiTotal),
      ]);
      grandRow.font = { bold: true };
      grandRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD8DEEE' } };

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
    this.saveFile(blob, `${this.baseFilename(payload)}.xlsx`);
  }

  public exportAsPdf(payload: BonusExportPayload): void {
    const doc = this.createPdf({ orientation: 'landscape' });
    const generatedAt = new Date().toLocaleString();
    const configs = buildBonusExportSheetConfigs(payload);

    for (let i = 0; i < configs.length; i++) {
      if (i > 0) doc.addPage();
      const { detail, formatter, sectionTitle } = configs[i];
      const colHeaders = [
        'Project Type',
        'Position',
        ...detail.monthHeaders,
        this.totalHeader(payload),
      ];

      doc.setFontSize(15);
      doc.setFont('helvetica', 'bold');
      doc.text('Bonus Expenditure Report', 14, 14);

      doc.setFontSize(11);
      doc.text(sectionTitle, 14, 21);

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(
        `${this.periodLabel(payload)}: ${payload.periodCode} (${payload.period})   |   Country: ${payload.country}   |   Generated: ${generatedAt}`,
        14,
        27,
      );

      const body: string[][] = [];
      for (const group of detail.groups) {
        body.push([group.categoryLabel, '', ...detail.monthHeaders.map(() => ''), '']);
        for (const row of group.rows) {
          body.push([
            '',
            this.positionLabel(row.level),
            ...row.counts.map(formatter),
            formatter(row.piTotal),
          ]);
        }
        body.push([
          'Subtotal',
          '',
          ...group.subtotalCounts.map(formatter),
          formatter(group.subtotalPiTotal),
        ]);
      }
      body.push([
        'Grand Total',
        '',
        ...detail.grandTotalCounts.map(formatter),
        formatter(detail.grandTotalPiTotal),
      ]);

      this.runAutoTable(doc, {
        startY: 33,
        head: [colHeaders],
        body,
        showHead: 'firstPage',
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: [2, 7, 105], textColor: 255, fontStyle: 'bold' },
        didParseCell: (data) => {
          const raw = data.row.raw as string[];
          const isGroupHeader =
            data.section !== 'head' &&
            data.column.index === 0 &&
            raw[0] !== '' &&
            raw[0] !== 'Subtotal' &&
            raw[0] !== 'Grand Total';
          const isSummaryRow = raw[0] === 'Subtotal' || raw[0] === 'Grand Total';
          if (isGroupHeader) {
            data.cell.styles.fontStyle = 'bolditalic';
            data.cell.styles.fillColor = [245, 247, 250];
          }
          if (isSummaryRow) {
            data.cell.styles.fontStyle = 'bold';
            data.cell.styles.fillColor =
              raw[0] === 'Grand Total' ? [216, 222, 238] : [238, 240, 246];
          }
        },
      });
    }

    doc.save(`${this.baseFilename(payload)}.pdf`);
  }

  public exportAsCsv(payload: BonusExportPayload): void {
    const generatedAt = new Date().toLocaleString();
    const configs = buildBonusExportSheetConfigs(payload);
    const lines: string[] = [];

    const escape = (v: string | number) => `"${String(v).replaceAll('"', '""')}"`;

    for (let i = 0; i < configs.length; i++) {
      if (i > 0) lines.push('', '');
      const { detail, formatter, sectionTitle } = configs[i];
      const colHeaders = [
        'Project Type',
        'Position',
        ...detail.monthHeaders,
        this.totalHeader(payload),
      ];

      const periodValueLabel = `${payload.periodCode} (${payload.period})`;
      lines.push(
        escape('Bonus Expenditure Report'),
        escape(sectionTitle),
        `${escape(this.periodLabel(payload))},${escape(periodValueLabel)}`,
        `${escape('Country')},${escape(payload.country)}`,
        `${escape('Generated')},${escape(generatedAt)}`,
        '',
        colHeaders.map(escape).join(','),
      );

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
    this.saveFile(blob, `${this.baseFilename(payload)}.csv`);
  }
}
