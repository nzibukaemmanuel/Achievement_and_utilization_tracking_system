import type { SystemHighlight } from '@core/types/welcome.types';

export const SYSTEM_CHALLENGES: readonly string[] = [
  'Achievements and delivery performance lived in scattered spreadsheets, with no single source of truth.',
  'Utilization across projects was only visible after the fact, making capacity planning reactive.',
  'Bonus calculations were manual and inconsistent, with little transparency into how scores were derived.',
  'Program Increment objectives lived outside the tools that measured whether they were actually met.',
];

export const SYSTEM_HIGHLIGHTS: readonly SystemHighlight[] = [
  {
    icon: 'folders',
    title: 'Assignments & Utilization',
    description:
      'Tracks who is staffed on which project each month and computes capacity utilization automatically.',
  },
  {
    icon: 'layout-grid',
    title: 'PI Objectives',
    description:
      'Defines Program Increment goals per project, scoped to the metrics that matter for that period.',
  },
  {
    icon: 'chart-no-axes-column-increasing',
    title: 'Performance Scoring',
    description:
      'Captures project metric scores each PI and rolls them up into a final target achievement.',
  },
  {
    icon: 'calculator',
    title: 'Bonus Computation',
    description:
      'Turns achievement scores into consistent, auditable bonus calculations reviewed by Finance.',
  },
  {
    icon: 'monitor',
    title: 'Role-based Dashboards',
    description:
      'Delivery Coaches, Staffing, and Finance each get a dashboard tailored to the decisions they own.',
  },
];
