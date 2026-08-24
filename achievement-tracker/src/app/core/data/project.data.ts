import { FrameworkColumn, ObjectiveScoreRow, ScoringFramework } from '@core/types/project.types';

export const DEFAULT_COLUMNS: FrameworkColumn[] = [
  { id: 'delivery', name: 'Delivery', visible: true },
  { id: 'quality', name: 'Quality', visible: true },
  { id: 'governance', name: 'Governance', visible: true },
  { id: 'risk', name: 'Risk', visible: false },
  { id: 'customer', name: 'Customer Impact', visible: false },
];

export const SEED_FRAMEWORKS: ScoringFramework[] = [
  {
    id: 'f1',
    name: 'Platform Delivery',
    weights: { delivery: '35%', quality: '30%', governance: '20%', risk: '10%', customer: '5%' },
  },
  {
    id: 'f2',
    name: 'Client Delivery',
    weights: { delivery: '40%', quality: '25%', governance: '20%', risk: '10%', customer: '5%' },
  },
];

export const createObjectiveScoreRow = (id: string, isDefault = true): ObjectiveScoreRow => ({
  id,
  isDefault,
  objective: '',
  objectiveScore: '',
  businessValueRank: '',
  businessValue: '',
  description: '',
});
