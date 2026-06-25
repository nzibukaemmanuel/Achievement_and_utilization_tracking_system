export const ProjectType = {
  Client: 'Client',
  Internal: 'Internal',
} as const;

export type ProjectType = (typeof ProjectType)[keyof typeof ProjectType];
