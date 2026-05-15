export interface ScoringFramework {
  id: string;
  name: string;
  weights: Record<string, number>;
}

export interface ColumnDef {
  id: string;
  name: string;
  visible: boolean;
}
