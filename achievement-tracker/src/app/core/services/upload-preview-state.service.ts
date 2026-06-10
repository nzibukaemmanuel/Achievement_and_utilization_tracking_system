import { Injectable, signal } from '@angular/core';
import type { UploadScoresType } from '@core/types/store.types';

const PREVIEW_KEY = 'auts_upload_preview';
const SUBMITTED_KEY = 'auts_upload_submitted';

type PreviewSnapshot = {
  piId: string;
  piCode: string;
  type: UploadScoresType;
  columns: string[];
  rows: Record<string, string>[];
  fileName: string | null;
  metrics: Array<{ id: string; name: string }>;
};

type SubmittedSnapshot = {
  piId: string;
  piCode: string;
  columns: string[];
  rows: Record<string, string>[];
};

@Injectable({ providedIn: 'root' })
export class UploadPreviewStateService {
  public readonly piId = signal('');
  public readonly piCode = signal('');
  public readonly type = signal<UploadScoresType | null>(null);
  public readonly columns = signal<string[]>([]);
  public readonly rows = signal<Record<string, string>[]>([]);
  public readonly fileName = signal<string | null>(null);
  public readonly metrics = signal<Array<{ id: string; name: string }>>([]);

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
    sessionStorage.setItem(PREVIEW_KEY, JSON.stringify(data));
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
    sessionStorage.removeItem(PREVIEW_KEY);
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
