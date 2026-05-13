export type GlobalMetricStatus = 'Active' | 'Deactivated';

export type GlobalMetric = {
  readonly id: string;
  readonly name: string;
  readonly status: GlobalMetricStatus;
};
