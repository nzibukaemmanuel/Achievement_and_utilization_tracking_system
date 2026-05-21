export interface ScoringFramework {
  id: string;
  name: string;
  weights: Record<string, number>;
  createdAt: string;
  createdBy: string;
  status: 'Active' | 'Deactivated';
}

export interface ColumnDef {
  id: string;
  name: string;
  visible: boolean;
}
