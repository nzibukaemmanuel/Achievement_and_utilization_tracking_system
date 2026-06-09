import { Injectable, signal } from '@angular/core';
import type { UploadScoresType } from '@core/types/store.types';

@Injectable({ providedIn: 'root' })
export class UploadPreviewStateService {
  public readonly piId = signal('');
  public readonly piCode = signal('');
  public readonly type = signal<UploadScoresType | null>(null);
  public readonly columns = signal<string[]>([]);
  public readonly rows = signal<Record<string, string>[]>([]);
  public readonly fileName = signal<string | null>(null);
  public readonly metrics = signal<Array<{ id: string; name: string }>>([]);

  public set(data: {
    piId: string;
    piCode: string;
    type: UploadScoresType;
    columns: string[];
    rows: Record<string, string>[];
    fileName: string | null;
    metrics: Array<{ id: string; name: string }>;
  }): void {
    this.piId.set(data.piId);
    this.piCode.set(data.piCode);
    this.type.set(data.type);
    this.columns.set(data.columns);
    this.rows.set(data.rows);
    this.fileName.set(data.fileName);
    this.metrics.set(data.metrics);
  }

  public readonly submittedPiId = signal('');
  public readonly submittedPiCode = signal('');
  public readonly submittedColumns = signal<string[]>([]);
  public readonly submittedRows = signal<Record<string, string>[]>([]);

  public setSubmitted(data: {
    piId: string;
    piCode: string;
    columns: string[];
    rows: Record<string, string>[];
  }): void {
    this.submittedPiId.set(data.piId);
    this.submittedPiCode.set(data.piCode);
    this.submittedColumns.set(data.columns);
    this.submittedRows.set(data.rows);
  }

  public clear(): void {
    this.piId.set('');
    this.piCode.set('');
    this.type.set(null);
    this.columns.set([]);
    this.rows.set([]);
    this.fileName.set(null);
    this.metrics.set([]);
  }
}
