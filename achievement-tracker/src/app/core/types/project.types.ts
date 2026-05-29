export type PiProject = {
  id: string;
  name: string;
  type: string;
  bonusEligible: string;
};

export type ProjectScore = {
  id: string;
  projectName: string;
  scores: Record<string, number | null>;
};

export type FrameworkColumn = {
  id: string;
  name: string;
  visible: boolean;
};

export type ScoringFramework = {
  id: string;
  name: string;
  weights: Record<string, string>;
};
