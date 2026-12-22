import {
  formatStabilitySync,
  stabilityFailureHint,
  stabilitySyncClass,
  summarizeProjectStabilitySync,
  summarizeStabilitySync,
} from './stability-sync.utils';
import type {
  StabilitySyncInfo,
  StabilitySyncResult,
} from '@core/types/operational-stability.types';

const result = (
  name: string,
  syncStatus: StabilitySyncResult['syncStatus'],
  errorMessage: string | null = null,
): StabilitySyncResult => ({
  id: name,
  project: { id: name, name },
  syncStatus,
  stabilityValue: null,
  errorMessage,
});

describe('summarizeStabilitySync', () => {
  it('says there is nothing to sync for a PI without projects', () => {
    expect(summarizeStabilitySync([]).kind).toBe('info');
  });

  it('reports success with the number of projects', () => {
    expect(summarizeStabilitySync([result('A', 'SUCCESS'), result('B', 'SUCCESS')])).toEqual({
      kind: 'success',
      message: 'Operational Stability synced for 2 projects.',
    });
  });

  it('reports an error with the reason when every project failed', () => {
    expect(summarizeStabilitySync([result('A', 'FAILED', 'SLA Monitor is down')])).toEqual({
      kind: 'error',
      message: 'Operational Stability could not be synced. SLA Monitor is down',
    });
  });

  it('gives counts that add up to the number of projects', () => {
    const projects = [
      ...Array.from({ length: 3 }, (_, i) => result(`partial-${i}`, 'PARTIAL', 'only two months')),
      ...Array.from({ length: 20 }, (_, i) =>
        result(`failed-${i}`, 'FAILED', 'project not in the service mapping'),
      ),
    ];
    const summary = summarizeStabilitySync(projects);
    expect(summary.message).toBe(
      'Operational Stability sync finished for 23 projects: 3 partial, 20 failed. project not in the service mapping. Ask an SLA Monitor admin to map a service to this project.',
    );
  });

  it('reports how many failed or were partial when only some synced', () => {
    const summary = summarizeStabilitySync([
      result('A', 'SUCCESS'),
      result('B', 'FAILED', 'No data'),
      result('C', 'PARTIAL'),
    ]);
    expect(summary.kind).toBe('info');
    expect(summary.message).toContain(
      'sync finished for 3 projects: 1 synced, 1 partial, 1 failed.',
    );
    expect(summary.message).toContain('No data');
  });
});

describe('summarizeProjectStabilitySync', () => {
  it('reports success for the project', () => {
    expect(summarizeProjectStabilitySync(result('Alpha', 'SUCCESS'))).toEqual({
      kind: 'success',
      message: 'Operational Stability synced for Alpha.',
    });
  });

  it('reports the reason when the project failed', () => {
    const summary = summarizeProjectStabilitySync(result('Alpha', 'FAILED', 'No service found'));
    expect(summary.kind).toBe('error');
    expect(summary.message).toContain('Alpha');
    expect(summary.message).toContain('No service found');
  });

  it('flags a partial result as information', () => {
    expect(summarizeProjectStabilitySync(result('Alpha', 'PARTIAL', 'Missing month')).kind).toBe(
      'info',
    );
  });
});

describe('stabilityFailureHint', () => {
  it('knows the two SLA Monitor reasons that are fixed outside AUTS', () => {
    expect(stabilityFailureHint('Project not in the service mapping')).toContain('map a service');
    expect(stabilityFailureHint('no probe data in period')).toContain('probes');
  });

  it('gives nothing for other or missing reasons', () => {
    expect(stabilityFailureHint('timeout')).toBe('');
    expect(stabilityFailureHint(null)).toBe('');
  });
});

describe('formatStabilitySync', () => {
  const info = (over: Partial<StabilitySyncInfo> = {}): StabilitySyncInfo => ({
    syncStatus: 'SUCCESS',
    errorMessage: null,
    lastSyncedAt: '2026-11-26T10:14:00',
    lastAttemptAt: '2026-11-26T10:14:00',
    ...over,
  });

  it('says a project that was never synced has not been synced yet', () => {
    expect(formatStabilitySync(undefined)).toBe('Not synced yet');
    expect(formatStabilitySync(info({ syncStatus: 'PENDING', lastSyncedAt: null }))).toBe(
      'Not synced yet',
    );
  });

  it('shows when a successful sync happened, with the time', () => {
    expect(formatStabilitySync(info())).toBe('Synced · 26 Nov 2026, 10:14');
  });

  it('shows the reason for a failed sync', () => {
    expect(
      formatStabilitySync(
        info({
          syncStatus: 'FAILED',
          errorMessage: 'project not in the service mapping',
          lastSyncedAt: null,
        }),
      ),
    ).toBe(
      'Failed · project not in the service mapping. Ask an SLA Monitor admin to map a service to this project.',
    );
  });

  it('adds a hint for a project with no probe data and none for other reasons', () => {
    expect(
      formatStabilitySync(
        info({ syncStatus: 'FAILED', errorMessage: 'no probe data in period', lastSyncedAt: null }),
      ),
    ).toBe('Failed · no probe data in period. Check that SLA Monitor probes ran during this PI.');
    expect(
      formatStabilitySync(
        info({
          syncStatus: 'FAILED',
          errorMessage: 'SLA Monitor is unreachable',
          lastSyncedAt: null,
        }),
      ),
    ).toBe('Failed · SLA Monitor is unreachable');
  });

  it('also shows the last successful sync of a project whose latest attempt failed', () => {
    expect(
      formatStabilitySync(
        info({ syncStatus: 'FAILED', errorMessage: 'SLA Monitor is unreachable' }),
      ),
    ).toBe('Failed · SLA Monitor is unreachable · last synced 26 Nov 2026, 10:14');
  });

  it('shows a partial sync with its reason', () => {
    expect(
      formatStabilitySync(info({ syncStatus: 'PARTIAL', errorMessage: 'only two months' })),
    ).toBe('Partial · only two months · last synced 26 Nov 2026, 10:14');
  });

  it('still says failed when no reason was recorded', () => {
    expect(
      formatStabilitySync(info({ syncStatus: 'FAILED', errorMessage: null, lastSyncedAt: null })),
    ).toBe('Failed');
  });

  it('shows a success with no recorded time without a time', () => {
    expect(formatStabilitySync(info({ lastSyncedAt: null }))).toBe('Synced');
  });
});

describe('stabilitySyncClass', () => {
  const status = (syncStatus: StabilitySyncInfo['syncStatus']): StabilitySyncInfo => ({
    syncStatus,
    errorMessage: null,
    lastSyncedAt: null,
    lastAttemptAt: null,
  });

  it('is red for a failed sync and amber for a partial one', () => {
    expect(stabilitySyncClass(status('FAILED'))).toBe('text-brandError-700');
    expect(stabilitySyncClass(status('PARTIAL'))).toBe('text-brandWarning-700');
  });

  it('adds nothing for a successful, pending or unknown sync', () => {
    expect(stabilitySyncClass(status('SUCCESS'))).toBe('');
    expect(stabilitySyncClass(status('PENDING'))).toBe('');
    expect(stabilitySyncClass(undefined)).toBe('');
  });
});
