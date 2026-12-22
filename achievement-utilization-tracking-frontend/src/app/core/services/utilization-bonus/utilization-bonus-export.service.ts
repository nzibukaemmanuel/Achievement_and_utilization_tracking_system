import { Injectable, inject } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { saveAs } from 'file-saver';
import ExcelJS from 'exceljs';
import jsPDF, { type jsPDFOptions } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { UTILIZATION_BONUS_EXPORT } from '@graphql/queries/utilization-bonus.queries';
import {
  UtilizationBonusExportFormat,
  UtilizationBonusExportItem,
  UtilizationBonusExportResponse,
  UtilizationBonusExportVars,
} from '@core/types/utilization-bonus.types';
import { firstValueFrom } from 'rxjs';
import { UTILIZATION_BONUS_EXPORT_HEADERS } from '@core/data/utilization-bonus.data';
import { COUNTRY_TO_BACKEND } from '@core/data/resource.data';
import { BonusPeriodListItem } from '@core/types/bonus-period.types';

const EXCEL_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const EMPTY_MESSAGE = 'No utilization bonus data to export.';

@Injectable({ providedIn: 'root' })
export class UtilizationBonusExportService {
  private readonly _apollo = inject(Apollo);

  public createWorkbook(): ExcelJS.Workbook {
    return new ExcelJS.Workbook();
  }

  public createPdf(opts?: jsPDFOptions): jsPDF {
    return new jsPDF(opts);
  }

  public runAutoTable(doc: jsPDF, opts: Parameters<typeof autoTable>[1]): void {
    autoTable(doc, opts);
  }

  public saveFile(blob: Blob, filename: string): void {
    saveAs(blob, filename);
  }

  public async export(
    bonusPeriod: BonusPeriodListItem,
    format: UtilizationBonusExportFormat = 'excel',
    warning: string | null = null,
    country: string | null = null,
  ): Promise<void> {
    const pageSize = 250;
    const all: UtilizationBonusExportItem[] = [];
    await this.fetchExportPage(bonusPeriod.id, country, pageSize, 0, all);

    if (format === 'pdf') this.buildAndSavePdf(all, bonusPeriod, warning);
    else await this.buildAndSaveWorkbook(all, bonusPeriod, warning);
  }

  private async fetchExportPage(
    bonusPeriodId: string,
    country: string | null,
    pageSize: number,
    page: number,
    all: UtilizationBonusExportItem[],
  ): Promise<void> {
    const vars: UtilizationBonusExportVars = {
      input: {
        bonusPeriodId,
        country:
          Object.entries(COUNTRY_TO_BACKEND).find(([label]) => label === country)?.[1] ?? null,
        page: { page, pageSize },
      },
    };

    const result = (await firstValueFrom(
      this._apollo.query<UtilizationBonusExportResponse, UtilizationBonusExportVars>({
        query: UTILIZATION_BONUS_EXPORT,
        variables: vars,
        fetchPolicy: 'network-only',
      }),
    )) as { data: UtilizationBonusExportResponse };

    const exportResult = result.data.utilizationBonusExport;
    all.push(...(exportResult.content || []));
    if (!exportResult.meta.isLast) {
      await this.fetchExportPage(bonusPeriodId, country, pageSize, page + 1, all);
    }
  }

  private toRow(it: UtilizationBonusExportItem): (string | number | null)[] {
    return [
      it.employeeId,
      it.fullName,
      it.startDate,
      it.endDate,
      it.maxPercentOfSalary,
      it.utilizationMonth1,
      it.utilizationScore1,
      it.utilizationCapAmount1,
      it.utilizationMonth2,
      it.utilizationScore2,
      it.utilizationCapAmount2,
      it.utilizationMonth3,
      it.utilizationScore3,
      it.utilizationCapAmount3,
    ];
  }

  private async buildAndSaveWorkbook(
    items: UtilizationBonusExportItem[],
    bonusPeriod: BonusPeriodListItem,
    warning: string | null,
  ) {
    const wb = this.createWorkbook();
    wb.creator = 'Achievement Tracker';

    const ws = wb.addWorksheet('Utilization bonus');

    ws.addRow(UTILIZATION_BONUS_EXPORT_HEADERS);
    items.forEach((it) => ws.addRow(this.toRow(it)));

    // On its own sheet so the data sheet keeps the layout payroll reads.
    if (warning) {
      const warningSheet = wb.addWorksheet('Warning');
      warningSheet.addRow([warning]).font = { bold: true, color: { argb: 'FFB91C1C' } };
      warningSheet.getColumn(1).width = 120;
    }

    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: EXCEL_MIME });
    this.saveFile(blob, `utilization-bonus-${bonusPeriod.code}.xlsx`);
  }

  private buildAndSavePdf(
    items: UtilizationBonusExportItem[],
    bonusPeriod: BonusPeriodListItem,
    warning: string | null,
  ) {
    const doc = this.createPdf({ orientation: 'landscape' });
    const marginX = 14;

    doc.setFontSize(15);
    doc.setFont('helvetica', 'bold');
    doc.text('Utilization Bonus Report', marginX, 14);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Utilization Period: ${bonusPeriod.code}`, marginX, 21);

    let tableStartY = 26;
    if (warning) {
      doc.setTextColor(185, 28, 28);
      doc.setFont('helvetica', 'bold');
      doc.text(warning, marginX, 27, { maxWidth: doc.internal.pageSize.width - marginX * 2 });
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(0, 0, 0);
      tableStartY = 38;
    }

    this.runAutoTable(doc, {
      startY: tableStartY,
      head: [UTILIZATION_BONUS_EXPORT_HEADERS],
      body: items.length
        ? items.map((it) => this.toRow(it).map((c) => c ?? ''))
        : [[EMPTY_MESSAGE]],
      showHead: 'everyPage',
      styles: { fontSize: 6, cellPadding: 1.5, overflow: 'linebreak' },
      headStyles: { fillColor: [2, 7, 105], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [245, 247, 250] },
    });

    const pageCount = doc.getNumberOfPages();
    const { width, height } = doc.internal.pageSize;
    doc.setFontSize(8);
    for (let page = 1; page <= pageCount; page++) {
      doc.setPage(page);
      doc.text(`Page ${page} of ${pageCount}`, width - marginX, height - 6, { align: 'right' });
    }

    doc.save(`utilization-bonus-${bonusPeriod.code}.pdf`);
  }
}
