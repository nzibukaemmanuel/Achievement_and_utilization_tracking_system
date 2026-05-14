export interface PerformanceMetric {
  id: string;
  name: string;
  weight: number;
}

export interface AvailableMetric extends Omit<PerformanceMetric, 'weight'> {}
