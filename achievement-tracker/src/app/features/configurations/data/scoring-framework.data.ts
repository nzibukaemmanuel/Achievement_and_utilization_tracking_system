import { ScoringFramework } from '@configurations/types/scoring-framework.types';

export function createScoringFramework(
  name: string,
  weights: ScoringFramework['weights'],
  createdAt: string,
): ScoringFramework {
  return {
    id: crypto.randomUUID(),
    name,
    weights,
    createdAt,
    createdBy: 'You',
    status: 'Active',
  };
}
