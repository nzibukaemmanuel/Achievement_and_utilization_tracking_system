import type { ChoiceConfig, MatrixConfig, NpsConfig } from '@core/types/form-template.types';

const DEFAULT_NPS_MIN = 0;
const DEFAULT_NPS_MAX = 10;

function safeParse<T extends object>(config: string | null, fallback: T): T {
  if (!config) return fallback;
  try {
    return { ...fallback, ...JSON.parse(config) };
  } catch {
    return fallback;
  }
}

export function parseChoiceConfig(config: string | null): ChoiceConfig {
  return safeParse<ChoiceConfig>(config, { options: [] });
}

export function parseMatrixConfig(config: string | null): MatrixConfig {
  return safeParse<MatrixConfig>(config, { rows: [], columns: [] });
}

export function parseNpsConfig(config: string | null): NpsConfig {
  return safeParse<NpsConfig>(config, { min: DEFAULT_NPS_MIN, max: DEFAULT_NPS_MAX });
}
