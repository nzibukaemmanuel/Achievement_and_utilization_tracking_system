import { Injectable } from '@angular/core';
import { saveAs } from 'file-saver';
import ExcelJS from 'exceljs';
import jsPDF, { type jsPDFOptions } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  BonusScoresExportFormat,
  BonusScoresExportPayload,
} from '@core/types/bonus-scores.types';
import {
  BONUS_SCORES_EXPORT_HEADERS,
  BONUS_SCORES_WARNING_HEADERS,
  bonusScoresExportBaseName,
} from '@core/data/bonus-scores-export.data';

const EXCEL_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const EMPTY_MESSAGE = 'No bonus scores to export.';
const PDF_STYLES = { fontSize: 8, cellPadding: 2 };
const PDF_HEAD_STYLES = { fillColor: [2, 7, 105] as [number, number, number], textColor: 255 };
const HEADER_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8ECF4' } } as const;

@Injectable({ providedIn: 'root' })
export class BonusScoresExportService {
  public createWorkbook(): ExcelJS.Workbook {
    return new ExcelJS.Workbook();
  }

  public createPdf(opts?: jsPDFOptions): jsPDF {
    return new jsPDF(opts);
  }

  public runAutoTable(doc: jsPDF, opts: Parameters<typeof autoTable>[1]): void {
    autoTable(doc, opts);
  }

  public savePdf(doc: jsPDF, filename: string): void {
    doc.save(filename);
  }

  public saveFile(blob: Blob, filename: string): void {
    saveAs(blob, filename);
  }

  public async export(
    payload: BonusScoresExportPayload,
    format: BonusScoresExportFormat,
  ): Promise<void> {
    if (format === 'excel') await this.exportAsExcel(payload);
    else this.exportAsPdf(payload);
  }

  public exportAsPdf(payload: BonusScoresExportPayload): void {
    const doc = this.createPdf({ orientation: 'landscape' });
    const marginX = 14;

    doc.setFontSize(15);
    doc.setFont('helvetica', 'bold');
    doc.text('Bonus Scores Report', marginX, 14);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Bonus Period: ${payload.periodLabel || 'All Bonus Periods'}`, marginX, 21);
    doc.text(`Filters: ${this.filtersText(payload)}`, marginX, 26);
    doc.text(`Generated: ${payload.generatedAt}`, marginX, 31);
    doc.text(this.warningsSummary(payload, 'page'), marginX, 36);

    this.runAutoTable(doc, {
      startY: 41,
      head: [[...BONUS_SCORES_EXPORT_HEADERS]],
      body: payload.rows.length
        ? payload.rows.map((r) => [r.employeeName, r.project, r.position, r.country, r.bonusScore])
        : [[EMPTY_MESSAGE]],
      showHead: 'everyPage',
      styles: PDF_STYLES,
      headStyles: PDF_HEAD_STYLES,
    });

    if (payload.warnings.length > 0) {
      doc.addPage();
      doc.setFontSize(15);
      doc.setFont('helvetica', 'bold');
      doc.text('Calculation Warnings', marginX, 14);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(`Bonus Period: ${payload.periodLabel || 'All Bonus Periods'}`, marginX, 21);

      this.runAutoTable(doc, {
        startY: 26,
        head: [[...BONUS_SCORES_WARNING_HEADERS]],
        body: payload.warnings.map((w) => [w.employeeName, w.project, w.reason, w.action, w.dates]),
        showHead: 'everyPage',
        styles: PDF_STYLES,
        headStyles: PDF_HEAD_STYLES,
      });
    }

    this.savePdf(doc, `${bonusScoresExportBaseName(payload.periodCode)}.pdf`);
  }

  public async exportAsExcel(payload: BonusScoresExportPayload): Promise<void> {
    const wb = this.createWorkbook();
    wb.creator = 'Achievement Tracker';

    this.addScoresSheet(wb, payload);
    if (payload.warnings.length > 0) this.addWarningsSheet(wb, payload);

    const buf = await wb.xlsx.writeBuffer();
    this.saveFile(
      new Blob([buf], { type: EXCEL_MIME }),
      `${bonusScoresExportBaseName(payload.periodCode)}.xlsx`,
    );
  }

  private addScoresSheet(wb: ExcelJS.Workbook, payload: BonusScoresExportPayload): void {
    const ws = wb.addWorksheet('Bonus Scores');

    ws.addRow(['Bonus Scores Report']).font = { bold: true, size: 16 };
    ws.addRow([`Bonus Period: ${payload.periodLabel || 'All Bonus Periods'}`]);
    ws.addRow([`Filters: ${this.filtersText(payload)}`]);
    ws.addRow([`Generated: ${payload.generatedAt}`]);
    ws.addRow([this.warningsSummary(payload, 'sheet')]);
    ws.addRow([]);

    const headerRow = ws.addRow([...BONUS_SCORES_EXPORT_HEADERS]);
    headerRow.font = { bold: true };
    headerRow.fill = HEADER_FILL;

    payload.rows.forEach((row) =>
      ws.addRow([row.employeeName, row.project, row.position, row.country, row.bonusScore]),
    );

    [28, 28, 22, 14, 14].forEach((width, i) => {
      ws.getColumn(i + 1).width = width;
    });
  }

  private addWarningsSheet(wb: ExcelJS.Workbook, payload: BonusScoresExportPayload): void {
    const ws = wb.addWorksheet('Warnings');

    ws.addRow(['Calculation Warnings']).font = { bold: true, size: 16 };
    ws.addRow([`Bonus Period: ${payload.periodLabel || 'All Bonus Periods'}`]);
    ws.addRow([]);

    const headerRow = ws.addRow([...BONUS_SCORES_WARNING_HEADERS]);
    headerRow.font = { bold: true };
    headerRow.fill = HEADER_FILL;

    payload.warnings.forEach((w) =>
      ws.addRow([w.employeeName, w.project, w.reason, w.action, w.dates]),
    );

    [28, 28, 44, 60, 22].forEach((width, i) => {
      ws.getColumn(i + 1).width = width;
    });
  }

  private filtersText(payload: BonusScoresExportPayload): string {
    return payload.appliedFilters.length > 0 ? payload.appliedFilters.join(', ') : 'None';
  }

  private warningsSummary(payload: BonusScoresExportPayload, place: 'sheet' | 'page'): string {
    const count = payload.warnings.length;
    return count === 0
      ? 'Calculation warnings: None'
      : `Calculation warnings: ${count} (listed on the Warnings ${place})`;
  }
}
