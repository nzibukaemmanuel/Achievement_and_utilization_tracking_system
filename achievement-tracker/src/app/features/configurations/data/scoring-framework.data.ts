import { ScoringFramework } from '@configurations/types/scoring-framework.types';

export function createScoringFramework(
  version: number,
  weights: ScoringFramework['weights'],
  createdAt: string,
): ScoringFramework {
  return {
    id: crypto.randomUUID(),
    name: `IPT-Scoring Framework.v${version}`,
    weights,
    createdAt,
    createdBy: 'You',
    status: 'Active',
  };
}
