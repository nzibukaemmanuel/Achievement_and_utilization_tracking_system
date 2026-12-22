import { describeClockItSync } from './clock-it-sync.utils';

describe('describeClockItSync', () => {
  it('returns null when there is no summary', () => {
    expect(describeClockItSync(null)).toBeNull();
    expect(describeClockItSync(undefined)).toBeNull();
  });

  it('returns null for an older entry that has no status', () => {
    expect(describeClockItSync({ entryCount: 10 })).toBeNull();
  });

  it('ignores a status it does not know', () => {
    expect(
      describeClockItSync({ entryCount: 10, status: 'RUNNING' as unknown as 'SUCCESS' }),
    ).toBeNull();
  });

  it('describes a successful sync without an error', () => {
    expect(describeClockItSync({ entryCount: 10, status: 'SUCCESS' })).toEqual({
      status: 'SUCCESS',
      label: 'Success',
      error: null,
    });
  });

  it('drops an error that arrives with a successful sync', () => {
    const display = describeClockItSync({ entryCount: 10, status: 'SUCCESS', error: 'Stale' });
    expect(display?.error).toBeNull();
  });

  it('describes a failed sync with its error message', () => {
    expect(
      describeClockItSync({
        entryCount: 10,
        status: 'FAILED',
        error: 'Could not reach the Clock-IT service.',
      }),
    ).toEqual({
      status: 'FAILED',
      label: 'Failed',
      error: 'Could not reach the Clock-IT service.',
    });
  });

  it('has no error for a failed sync that gave none', () => {
    expect(describeClockItSync({ entryCount: 10, status: 'FAILED' })?.error).toBeNull();
  });

  it('treats a blank error as no error', () => {
    expect(
      describeClockItSync({ entryCount: 10, status: 'FAILED', error: '   ' })?.error,
    ).toBeNull();
  });
});
