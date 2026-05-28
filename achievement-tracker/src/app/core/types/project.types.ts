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
