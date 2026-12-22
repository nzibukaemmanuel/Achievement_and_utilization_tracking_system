import { heldChangesFrom, syncInfoFrom, unsyncedFrom } from './stability-metrics.utils';
import type { OperationalStabilityMetric } from '@core/types/operational-stability.types';

const metric = (
  id: string,
  over: Partial<OperationalStabilityMetric> = {},
): OperationalStabilityMetric => ({
  id: `m-${id}`,
  project: { id, name: `Project ${id}` },
  stabilityValue: 99,
  syncStatus: 'SUCCESS',
  errorMessage: null,
  lastSyncedAt: '2026-11-26T10:14:00',
  lastAttemptAt: '2026-11-26T10:14:00',
  heldValue: null,
  heldAt: null,
  ...over,
});

describe('heldChangesFrom', () => {
  it('returns only the projects with a held value', () => {
    const result = heldChangesFrom([
      metric('p-1', { heldValue: 97.5, heldAt: '2026-11-01T10:00:00Z' }),
      metric('p-2'),
    ]);
    expect(result).toEqual({
      'p-1': { current: 99, held: 97.5, heldAt: '2026-11-01T10:00:00Z' },
    });
  });

  it('keeps a missing saved value as null', () => {
    const result = heldChangesFrom([metric('p-1', { stabilityValue: null, heldValue: 96 })]);
    expect(result['p-1']).toEqual({ current: null, held: 96, heldAt: null });
  });

  it('is empty when there are no metrics', () => {
    expect(heldChangesFrom([])).toEqual({});
  });
});

describe('syncInfoFrom', () => {
  it("records each project's status, reason and times", () => {
    const result = syncInfoFrom([
      metric('p-1'),
      metric('p-2', {
        syncStatus: 'FAILED',
        errorMessage: 'project not in the service mapping',
        lastSyncedAt: null,
      }),
    ]);
    expect(result['p-1']).toEqual({
      syncStatus: 'SUCCESS',
      errorMessage: null,
      lastSyncedAt: '2026-11-26T10:14:00',
      lastAttemptAt: '2026-11-26T10:14:00',
    });
    expect(result['p-2']).toMatchObject({
      syncStatus: 'FAILED',
      errorMessage: 'project not in the service mapping',
      lastSyncedAt: null,
    });
  });
});

describe('syncInfoFrom with an empty reason', () => {
  it('treats an empty reason as none', () => {
    const result = syncInfoFrom([metric('p-1', { syncStatus: 'FAILED', errorMessage: '' })]);
    expect(result['p-1'].errorMessage).toBeNull();
  });

  it('then gives a failed project the default reason', () => {
    const result = syncInfoFrom([metric('p-1', { syncStatus: 'FAILED', errorMessage: '' })]);
    expect(unsyncedFrom(result)['p-1']).toBe('Operation Stability was not synced');
  });
});

describe('unsyncedFrom', () => {
  const info = syncInfoFrom([
    metric('ok'),
    metric('pending', { syncStatus: 'PENDING', lastSyncedAt: null }),
    metric('failed', { syncStatus: 'FAILED', errorMessage: 'not in service mapping' }),
    metric('partial', { syncStatus: 'PARTIAL', errorMessage: 'only two months' }),
    metric('bare', { syncStatus: 'FAILED', errorMessage: null }),
  ]);

  it('keeps the failed and partial projects with their reason', () => {
    const result = unsyncedFrom(info);
    expect(result['failed']).toBe('not in service mapping');
    expect(result['partial']).toBe('only two months');
  });

  it('leaves out projects that synced or have not been synced yet', () => {
    const result = unsyncedFrom(info);
    expect(result['ok']).toBeUndefined();
    expect(result['pending']).toBeUndefined();
  });

  it('gives a default reason when none was recorded', () => {
    expect(unsyncedFrom(info)['bare']).toBe('Operation Stability was not synced');
  });
});
