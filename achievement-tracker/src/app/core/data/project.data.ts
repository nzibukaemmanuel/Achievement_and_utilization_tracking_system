import { FrameworkColumn, ObjectiveScoreRow, ScoringFramework } from '@core/types/project.types';

export const DEFAULT_COLUMNS: FrameworkColumn[] = [
  { id: 'delivery', name: 'Delivery', visible: true },
  { id: 'quality', name: 'Quality', visible: true },
  { id: 'governance', name: 'Governance', visible: true },
  { id: 'risk', name: 'Risk', visible: false },
  { id: 'customer', name: 'Customer Impact', visible: false },
];

export const DEFAULT_FRAMEWORKS: ScoringFramework[] = [
  {
    id: '1',
    name: 'Platform Delivery',
    weights: {
      delivery: '35%',
      quality: '25%',
      governance: '20%',
      risk: '10%',
      customer: '10%',
    },
  },
  {
    id: '2',
    name: 'Customer Growth',
    weights: {
      delivery: '20%',
      quality: '15%',
      governance: '15%',
      risk: '20%',
      customer: '30%',
    },
  },
  {
    id: '3',
    name: 'Operational Excellence',
    weights: {
      delivery: '25%',
      quality: '30%',
      governance: '25%',
      risk: '10%',
      customer: '10%',
    },
  },
];


export const createObjectiveScoreRow = ( id: string ): ObjectiveScoreRow => ( {
  id,
  objectiveScore: '',
  businessValue: '',
} );
