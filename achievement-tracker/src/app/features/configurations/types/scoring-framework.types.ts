export interface ScoringFramework {
  id: string;
  name: string;
  weights: Record<string, number>;
  createdAt: string;
  createdBy: string;
  status: 'Active' | 'Deactivated';
}

export interface ScoringFrameworkDetail {
  id: string;
  name: string;
  status: 'Active' | 'Deactivated';
  metrics: { name: string; weight: number }[];
  piCodes: string[];
}

export interface ColumnDef {
  id: string;
  name: string;
  visible: boolean;
}
