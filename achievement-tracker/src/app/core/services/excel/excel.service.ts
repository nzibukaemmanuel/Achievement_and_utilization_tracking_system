import { Injectable } from '@angular/core';
import * as XLSX from 'xlsx';

@Injectable({ providedIn: 'root' })
export class ExcelService {
  public downloadTemplate(
    filename: string,
    headers: string[],
    rows: (string | number)[][] = [],
  ): void {
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template');
    XLSX.writeFile(wb, filename);
  }

  public downloadExport(
    filename: string,
    metadataRows: string[][],
    dataHeaders: string[],
    dataRows: (string | number | null)[][],
  ): void {
    const sheetData: (string | number | null)[][] = [...metadataRows, [], dataHeaders, ...dataRows];
    const ws = XLSX.utils.aoa_to_sheet(sheetData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Achievement Export');
    XLSX.writeFile(wb, filename);
  }

  public async parseFile(file: File): Promise<Record<string, string>[]> {
    const buffer = await file.arrayBuffer();
    const wb = XLSX.read(buffer, { type: 'array' });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, string>>(ws, { defval: '' });
    return rows.map((row) =>
      Object.fromEntries(Object.entries(row).map(([k, v]) => [k, String(v)])),
    );
  }
}
