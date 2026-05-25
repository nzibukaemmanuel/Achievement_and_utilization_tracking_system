export type PiStatus = 'UPCOMING' | 'ACTIVE' | 'COMPLETED' | 'FINALIZED';

export interface Pi {
  id: string;
  code: string;
  startDate: string;
  endDate: string | null;
  status: PiStatus;
}

export interface CreatePiInput {
  name: string;
  startDate: Date | null;
  endDate: Date | null;
  scoringFrameworkId: string;
}
