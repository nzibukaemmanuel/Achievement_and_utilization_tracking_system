import { print } from 'graphql';
import {
  GET_INDIVIDUAL_MONTHLY_SCORES,
  INDIVIDUAL_MONTHLY_SCORE_FIELDS,
} from './queries/bonus-calculator.queries';
import { GET_MONTHLY_EARNED_BONUSES } from './queries/bonus-scores.queries';
import { COMPUTE_INDIVIDUAL_MONTHLY_SCORES } from './mutations/bonus-calculator.mutations';
import { OVERRIDE_BONUS_CAP } from './mutations/bonus-scores.mutations';
import { GET_EMPLOYEES } from './queries/resource.queries';

// The eligibility on a score row is the snapshot used at calculation time, so every document that
// returns a score row has to request it. The backend calls it bonusEligibility and rejects the
// whole query if the field name is wrong.
describe('score row eligibility fields', () => {
  it('requests bonusEligibility on each individual monthly score', () => {
    expect(INDIVIDUAL_MONTHLY_SCORE_FIELDS).toContain('bonusEligibility');
  });

  it.each([
    ['GET_INDIVIDUAL_MONTHLY_SCORES', GET_INDIVIDUAL_MONTHLY_SCORES],
    ['COMPUTE_INDIVIDUAL_MONTHLY_SCORES', COMPUTE_INDIVIDUAL_MONTHLY_SCORES],
  ])('%s requests bonusEligibility', (_name, document) => {
    expect(print(document)).toContain('bonusEligibility');
  });

  it('requests bonusEligibility for both the primary and the extra rows', () => {
    const occurrences = print(GET_INDIVIDUAL_MONTHLY_SCORES).match(/bonusEligibility/g) ?? [];
    expect(occurrences).toHaveLength(2);
  });
});

// A monthly earned bonus row combines several projects that can differ, and an employee has no
// eligibility of their own, so none of these documents may ask the backend for one.
describe('documents without an eligibility field', () => {
  it.each([
    ['GET_MONTHLY_EARNED_BONUSES', GET_MONTHLY_EARNED_BONUSES],
    ['OVERRIDE_BONUS_CAP', OVERRIDE_BONUS_CAP],
    ['GET_EMPLOYEES', GET_EMPLOYEES],
  ])('%s does not request an eligibility field', (_name, document) => {
    expect(print(document)).not.toMatch(/ligibility/);
  });
});
