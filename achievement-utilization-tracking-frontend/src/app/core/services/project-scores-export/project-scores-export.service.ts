import { Injectable } from '@angular/core';
import { saveAs } from 'file-saver';
import ExcelJS from 'exceljs';
import jsPDF, { type jsPDFOptions } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { ProjectScoresExportModel } from '@helpers/project-scores-export.utils';

const EXCEL_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const EMPTY_MESSAGE = 'No project scores to export.';

/** Many metric columns need smaller text to fit the page width. */
function pdfFontSize(columnCount: number): number {
  if (columnCount > 12) return 6;
  if (columnCount > 8) return 7;
  return 8;
}

@Injectable({ providedIn: 'root' })
export class ProjectScoresExportService {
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

  public async exportAsExcel(model: ProjectScoresExportModel): Promise<void> {
    const wb = this.createWorkbook();
    wb.creator = 'Achievement Tracker';
    const ws = wb.addWorksheet('Project Scores');

    ws.addRow([model.title]).font = { bold: true, size: 16 };
    for (const row of model.metadataRows) {
      ws.addRow(row).getCell(1).font = { bold: true };
    }
    ws.addRow([]);

    const headerRow = ws.addRow(model.headers);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF020769' } };
    ws.views = [{ state: 'frozen', ySplit: headerRow.number }];

    if (model.isEmpty) {
      ws.addRow([EMPTY_MESSAGE]).font = { italic: true };
    } else {
      // Scores stay numeric so they can be sorted and calculated on in Excel.
      for (const row of model.rows) ws.addRow(row);
    }

    ws.getColumn(1).width = 28;
    for (let i = 2; i <= model.headers.length; i++) {
      ws.getColumn(i).width = 18;
    }

    const buffer = await wb.xlsx.writeBuffer();
    this.saveFile(new Blob([buffer], { type: EXCEL_MIME }), `${model.fileBaseName}.xlsx`);
  }

  public exportAsPdf(model: ProjectScoresExportModel): void {
    const doc = this.createPdf({ orientation: 'landscape' });
    const marginX = 14;

    doc.setFontSize(15);
    doc.setFont('helvetica', 'bold');
    doc.text(model.title, marginX, 14);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    model.metadataRows.forEach(([label, value], i) => {
      doc.text(`${label}: ${value}`, marginX, 21 + i * 5);
    });
    const tableStartY = 21 + model.metadataRows.length * 5 + 3;

    // Many metric columns need smaller text to fit the page width.
    const fontSize = pdfFontSize(model.headers.length);

    this.runAutoTable(doc, {
      startY: tableStartY,
      head: [model.headers],
      body: model.isEmpty ? [[EMPTY_MESSAGE]] : model.rows.map((r) => r.map((c) => c ?? '')),
      showHead: 'everyPage',
      styles: { fontSize, cellPadding: 2, overflow: 'linebreak' },
      headStyles: { fillColor: [2, 7, 105], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [245, 247, 250] },
      didParseCell: (data) => {
        // Centre score columns; keep the project name left-aligned.
        if (data.column.index > 0) data.cell.styles.halign = 'center';
      },
    });

    const pageCount = doc.getNumberOfPages();
    const { width, height } = doc.internal.pageSize;
    doc.setFontSize(8);
    for (let page = 1; page <= pageCount; page++) {
      doc.setPage(page);
      doc.text(`Page ${page} of ${pageCount}`, width - marginX, height - 6, { align: 'right' });
    }

    doc.save(`${model.fileBaseName}.pdf`);
  }
}
