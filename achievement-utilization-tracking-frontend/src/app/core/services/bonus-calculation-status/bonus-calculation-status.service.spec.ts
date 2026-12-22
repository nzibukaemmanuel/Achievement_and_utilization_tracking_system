import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { of, throwError } from 'rxjs';
import { BonusCalculationStatusService } from './bonus-calculation-status.service';
import { SUCCESSFUL_CALCULATION } from '@core/data/bonus-calculation-status.data';
import { GET_BONUS_CALCULATION_STATUS } from '@graphql/queries/bonus-calculation-status.queries';

const record = (over: Record<string, unknown> = {}) => ({
  bonusPeriodId: 'bp-1',
  status: 'FAILED',
  noNewUpdate: false,
  lastAttemptAt: '2026-11-26T10:14:00',
  errorMessage: 'Clock-IT unreachable',
  ...over,
});

describe('BonusCalculationStatusService', () => {
  let service: BonusCalculationStatusService;
  let query: ReturnType<typeof vi.fn>;

  const respondWith = (bonusCalculationStatus: unknown) =>
    query.mockReturnValue(of({ data: { bonusCalculationStatus } }));

  beforeEach(() => {
    query = vi.fn().mockReturnValue(of({ data: { bonusCalculationStatus: null } }));
    TestBed.configureTestingModule({ providers: [{ provide: Apollo, useValue: { query } }] });
    service = TestBed.inject(BonusCalculationStatusService);
  });

  it('starts as a successful calculation', () => {
    expect(service.status()).toEqual(SUCCESSFUL_CALCULATION);
  });

  it('asks the API for the selected period, bypassing the cache', async () => {
    await service.load('bp-7');
    expect(query).toHaveBeenCalledWith({
      query: GET_BONUS_CALCULATION_STATUS,
      variables: { bonusPeriodId: 'bp-7' },
      fetchPolicy: 'network-only',
    });
  });

  it('holds the status the API returns', async () => {
    respondWith(record());
    await service.load('bp-1');
    expect(service.status()).toEqual({
      status: 'FAILED',
      noNewUpdate: false,
      lastAttemptAt: '2026-11-26T10:14:00',
      errorMessage: 'Clock-IT unreachable',
    });
  });

  it('keeps the no-new-update flag of a successful calculation', async () => {
    respondWith(record({ status: 'SUCCESS', noNewUpdate: true, errorMessage: null }));
    await service.load('bp-1');
    expect(service.status().noNewUpdate).toBe(true);
  });

  it('treats an empty failure reason as none', async () => {
    respondWith(record({ errorMessage: '' }));
    await service.load('bp-1');
    expect(service.status().errorMessage).toBeNull();
  });

  it('counts a period that was never calculated as successful', async () => {
    respondWith(record());
    await service.load('bp-1');
    respondWith(null);
    await service.load('bp-2');
    expect(service.status()).toEqual(SUCCESSFUL_CALCULATION);
  });

  it('resets to successful when no period is selected, without asking', async () => {
    respondWith(record());
    await service.load('bp-1');
    await service.load(null);
    expect(service.status()).toEqual(SUCCESSFUL_CALCULATION);
    expect(query).toHaveBeenCalledTimes(1);
  });

  it('counts a status that cannot be loaded as successful', async () => {
    respondWith(record());
    await service.load('bp-1');
    query.mockReturnValue(throwError(() => new Error('network')));
    await service.load('bp-2');
    expect(service.status()).toEqual(SUCCESSFUL_CALCULATION);
  });
});
