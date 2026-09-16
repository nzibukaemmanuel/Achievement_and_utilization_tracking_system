import type { UploadScoresType } from '@core/types/store.types';

export type PreviewSnapshot = {
  piId: string;
  piCode: string;
  type: UploadScoresType;
  columns: string[];
  rows: Record<string, string>[];
  fileName: string | null;
  metrics: Array<{ id: string; name: string }>;
  projects: Array<{ id: string; name: string }>;
};

export type SubmittedSnapshot = {
  piId: string;
  piCode: string;
  columns: string[];
  rows: Record<string, string>[];
};
