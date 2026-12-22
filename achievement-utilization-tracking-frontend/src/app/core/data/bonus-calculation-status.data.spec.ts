import {
  SUCCESSFUL_CALCULATION,
  isCalculationOutdated,
  outdatedBannerMessage,
  outdatedExportWarning,
} from './bonus-calculation-status.data';
import type { BonusCalculationStatus } from '@core/types/bonus-calculation-status.types';

const status = (over: Partial<BonusCalculationStatus> = {}): BonusCalculationStatus => ({
  ...SUCCESSFUL_CALCULATION,
  ...over,
});

describe('isCalculationOutdated', () => {
  it('is false for a successful calculation with an update', () => {
    expect(isCalculationOutdated(status())).toBe(false);
  });

  it('is false when the status is not known', () => {
    expect(isCalculationOutdated(null)).toBe(false);
  });

  it('is true when the latest attempt failed', () => {
    expect(isCalculationOutdated(status({ status: 'FAILED' }))).toBe(true);
  });

  it('is true when the latest attempt has not finished', () => {
    expect(isCalculationOutdated(status({ status: 'RUNNING' }))).toBe(true);
  });

  it('is true when it succeeded with no new update', () => {
    expect(isCalculationOutdated(status({ noNewUpdate: true }))).toBe(true);
  });
});

describe('outdatedBannerMessage', () => {
  it('says the latest attempt did not complete', () => {
    expect(outdatedBannerMessage(status({ status: 'FAILED' }))).toBe(
      'The latest bonus calculation did not complete, so the scores shown may be outdated.',
    );
  });

  it('says Clock-IT had no new update when it completed without one', () => {
    expect(outdatedBannerMessage(status({ noNewUpdate: true }))).toBe(
      'The latest bonus calculation completed, but Clock-IT had no new update, so the scores shown may be outdated.',
    );
  });

  it('says a calculation is still running', () => {
    expect(outdatedBannerMessage(status({ status: 'RUNNING' }))).toBe(
      'The latest bonus calculation is still running, so the scores shown may be outdated.',
    );
  });

  it('adds the reason the backend recorded for a failure', () => {
    expect(
      outdatedBannerMessage(status({ status: 'FAILED', errorMessage: 'Clock-IT unreachable' })),
    ).toMatch(/outdated\. Clock-IT unreachable$/);
  });

  it('keeps the earlier scores, so it never says none are available', () => {
    expect(outdatedBannerMessage(status({ status: 'FAILED' }))).not.toContain('no current');
  });
});

describe('outdatedExportWarning', () => {
  it('starts with a warning that the results may be outdated', () => {
    expect(outdatedExportWarning(status({ status: 'FAILED' }))).toMatch(
      /^Warning: these results may be outdated\./,
    );
  });

  it('gives the reason', () => {
    expect(outdatedExportWarning(status({ status: 'FAILED' }))).toContain('did not complete');
    expect(outdatedExportWarning(status({ status: 'RUNNING' }))).toContain('is still running');
    expect(outdatedExportWarning(status({ noNewUpdate: true }))).toContain(
      'Clock-IT had no new update',
    );
  });
});
