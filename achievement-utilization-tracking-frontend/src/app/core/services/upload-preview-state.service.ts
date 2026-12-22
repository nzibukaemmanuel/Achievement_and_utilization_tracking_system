import { Injectable, signal } from '@angular/core';
import type { UploadScoresType } from '@core/types/store.types';
import type { PreviewSnapshot, SubmittedSnapshot } from '@core/types/upload-preview.types';

const PREVIEW_KEY = 'auts_upload_preview';
const SUBMITTED_KEY = 'auts_upload_submitted';

@Injectable({ providedIn: 'root' })
export class UploadPreviewStateService {
  public readonly piId = signal('');
  public readonly piCode = signal('');
  public readonly type = signal<UploadScoresType | null>(null);
  public readonly columns = signal<string[]>([]);
  public readonly rows = signal<Record<string, string>[]>([]);
  public readonly fileName = signal<string | null>(null);
  public readonly metrics = signal<Array<{ id: string; name: string }>>([]);
  public readonly projects = signal<Array<{ id: string; name: string }>>([]);

  public readonly submittedPiId = signal('');
  public readonly submittedPiCode = signal('');
  public readonly submittedColumns = signal<string[]>([]);
  public readonly submittedRows = signal<Record<string, string>[]>([]);

  constructor() {
    this.restoreFromSession();
  }

  public set(data: PreviewSnapshot): void {
    this.piId.set(data.piId);
    this.piCode.set(data.piCode);
    this.type.set(data.type);
    this.columns.set(data.columns);
    this.rows.set(data.rows);
    this.fileName.set(data.fileName);
    this.metrics.set(data.metrics);
    this.projects.set(data.projects ?? []);
    sessionStorage.setItem(PREVIEW_KEY, JSON.stringify(data));
  }

  /** Replaces one cell of the previewed file and keeps the session copy in step. */
  public updateCell(rowIndex: number, column: string, value: string): void {
    const rows = this.rows();
    if (rowIndex < 0 || rowIndex >= rows.length || !this.columns().includes(column)) return;
    this.rows.set(rows.map((row, i) => (i === rowIndex ? { ...row, [column]: value } : row)));
    this.persistPreview();
  }

  public setSubmitted(data: SubmittedSnapshot): void {
    this.submittedPiId.set(data.piId);
    this.submittedPiCode.set(data.piCode);
    this.submittedColumns.set(data.columns);
    this.submittedRows.set(data.rows);
    sessionStorage.setItem(SUBMITTED_KEY, JSON.stringify(data));
  }

  public clear(): void {
    this.piId.set('');
    this.piCode.set('');
    this.type.set(null);
    this.columns.set([]);
    this.rows.set([]);
    this.fileName.set(null);
    this.metrics.set([]);
    this.projects.set([]);
    sessionStorage.removeItem(PREVIEW_KEY);
  }

  private persistPreview(): void {
    const type = this.type();
    if (!type) return;
    const snapshot: PreviewSnapshot = {
      piId: this.piId(),
      piCode: this.piCode(),
      type,
      columns: this.columns(),
      rows: this.rows(),
      fileName: this.fileName(),
      metrics: this.metrics(),
      projects: this.projects(),
    };
    sessionStorage.setItem(PREVIEW_KEY, JSON.stringify(snapshot));
  }

  private restoreFromSession(): void {
    try {
      const preview = sessionStorage.getItem(PREVIEW_KEY);
      if (preview) {
        const data = JSON.parse(preview) as PreviewSnapshot;
        this.piId.set(data.piId);
        this.piCode.set(data.piCode);
        this.type.set(data.type);
        this.columns.set(data.columns);
        this.rows.set(data.rows);
        this.fileName.set(data.fileName ?? null);
        this.metrics.set(data.metrics ?? []);
        this.projects.set(data.projects ?? []);
      }

      const submitted = sessionStorage.getItem(SUBMITTED_KEY);
      if (submitted) {
        const data = JSON.parse(submitted) as SubmittedSnapshot;
        this.submittedPiId.set(data.piId);
        this.submittedPiCode.set(data.piCode);
        this.submittedColumns.set(data.columns);
        this.submittedRows.set(data.rows);
      }
    } catch {
      sessionStorage.removeItem(PREVIEW_KEY);
      sessionStorage.removeItem(SUBMITTED_KEY);
    }
  }
}
