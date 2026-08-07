import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { UtilizationBonusExportService } from './utilization-bonus-export.service';
import type { UtilizationBonusExportItem } from '@core/types/utilization-bonus.types';
import type { BonusPeriodListItem } from '@core/types/bonus-period.types';
import { BonusStatus } from '@core/enums/bonus-status.enum';

const makeBonusPeriod = (overrides: Partial<BonusPeriodListItem> = {}): BonusPeriodListItem => ({
  id: 'pi-1',
  code: 'pi-1',
  startDate: '2026-01-01',
  endDate: '2026-03-31',
  status: BonusStatus.Finalized,
  createdAt: null,
  updatedAt: null,
  ...overrides,
});

const makeMockWb = (addRow: ReturnType<typeof vi.fn>) => ({
  creator: '',
  addWorksheet: vi.fn().mockReturnValue({ addRow }),
  xlsx: { writeBuffer: vi.fn().mockResolvedValue(new ArrayBuffer(8)) },
});

const makeItem = (
  overrides: Partial<UtilizationBonusExportItem> = {},
): UtilizationBonusExportItem => ({
  employeeId: 'emp-1',
  fullName: 'Jane Doe',
  startDate: '2026-01-01',
  endDate: '2026-03-31',
  maxPercentOfSalary: 10,
  utilizationMonth1: 'January',
  utilizationScore1: 90,
  utilizationCapAmount1: 100,
  utilizationMonth2: 'February',
  utilizationScore2: 95,
  utilizationCapAmount2: 100,
  utilizationMonth3: 'March',
  utilizationScore3: 92,
  utilizationCapAmount3: 100,
  ...overrides,
});

const makePage = (content: UtilizationBonusExportItem[], isLast: boolean) =>
  of({ data: { utilizationBonusExport: { content, meta: { isLast } } } });

describe('UtilizationBonusExportService', () => {
  let svc: UtilizationBonusExportService;
  let mockApollo: { query: ReturnType<typeof vi.fn> };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let mockWb: any;
  let mockSaveFile: (blob: Blob, filename: string) => void;
  let addRow: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockApollo = { query: vi.fn() };
    TestBed.configureTestingModule({
      providers: [UtilizationBonusExportService, { provide: Apollo, useValue: mockApollo }],
    });
    svc = TestBed.inject(UtilizationBonusExportService);

    addRow = vi.fn();
    mockWb = makeMockWb(addRow);
    mockSaveFile = vi.fn();
    vi.spyOn(svc, 'createWorkbook').mockReturnValue(mockWb);
    vi.spyOn(svc, 'saveFile').mockImplementation(mockSaveFile);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('queries a single page and stops when isLast is true', async () => {
    mockApollo.query.mockReturnValueOnce(makePage([makeItem()], true));

    await svc.export(makeBonusPeriod());

    expect(mockApollo.query).toHaveBeenCalledOnce();
    expect(mockApollo.query).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: { input: { bonusPeriodId: 'pi-1', page: { page: 0, pageSize: 250 } } },
        fetchPolicy: 'network-only',
      }),
    );
  });

  it('pages through results until isLast is true, accumulating items across pages', async () => {
    mockApollo.query
      .mockReturnValueOnce(makePage([makeItem({ employeeId: 'emp-1' })], false))
      .mockReturnValueOnce(makePage([makeItem({ employeeId: 'emp-2' })], true));

    await svc.export(makeBonusPeriod());

    expect(mockApollo.query).toHaveBeenCalledTimes(2);
    expect(mockApollo.query.mock.calls[0][0].variables).toEqual({
      input: { bonusPeriodId: 'pi-1', page: { page: 0, pageSize: 250 } },
    });
    expect(mockApollo.query.mock.calls[1][0].variables).toEqual({
      input: { bonusPeriodId: 'pi-1', page: { page: 1, pageSize: 250 } },
    });
    expect(addRow).toHaveBeenCalledTimes(3);
  });

  it('treats a missing content array as an empty page', async () => {
    mockApollo.query.mockReturnValueOnce(
      of({ data: { utilizationBonusExport: { content: null, meta: { isLast: true } } } }),
    );

    await expect(svc.export(makeBonusPeriod())).resolves.not.toThrow();
    expect(addRow).toHaveBeenCalledTimes(1);
  });

  it('writes the header row followed by one row per item, in column order', async () => {
    mockApollo.query.mockReturnValueOnce(makePage([makeItem()], true));

    await svc.export(makeBonusPeriod());

    expect(addRow.mock.calls[0][0]).toEqual([
      'Employee ID',
      'Full name',
      'Start date',
      'End date',
      'Max % of salary',
      'Utilization month 1',
      'Utilization score 1',
      'Utilization cap amount 1',
      'Utilization month 2',
      'Utilization score 2',
      'Utilization cap amount 2',
      'Utilization month 3',
      'Utilization score 3',
      'Utilization cap amount 3',
    ]);
    expect(addRow.mock.calls[1][0]).toEqual([
      'emp-1',
      'Jane Doe',
      '2026-01-01',
      '2026-03-31',
      10,
      'January',
      90,
      100,
      'February',
      95,
      100,
      'March',
      92,
      100,
    ]);
  });

  it('creates a worksheet named "Utilization bonus"', async () => {
    mockApollo.query.mockReturnValueOnce(makePage([], true));

    await svc.export(makeBonusPeriod());

    expect(mockWb.addWorksheet).toHaveBeenCalledWith('Utilization bonus');
  });

  it('saves the workbook with a filename derived from the bonusPeriodId', async () => {
    mockApollo.query.mockReturnValueOnce(makePage([], true));

    await svc.export(makeBonusPeriod({ id: 'pi-77', code: 'pi-77' }));

    expect(mockSaveFile).toHaveBeenCalledWith(expect.any(Blob), 'utilization-bonus-pi-77.xlsx');
  });
});
