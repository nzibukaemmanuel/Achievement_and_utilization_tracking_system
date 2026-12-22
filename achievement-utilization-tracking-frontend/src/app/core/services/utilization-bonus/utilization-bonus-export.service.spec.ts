import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { UtilizationBonusExportService } from './utilization-bonus-export.service';
import type { UtilizationBonusExportItem } from '@core/types/utilization-bonus.types';
import type { BonusPeriodListItem } from '@core/types/bonus-period.types';
import { BonusStatus } from '@core/enums/bonus-status.enum';
import { UTILIZATION_BONUS_EXPORT_HEADERS } from '@core/data/utilization-bonus.data';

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
  addWorksheet: vi.fn().mockReturnValue({ addRow, getColumn: vi.fn().mockReturnValue({}) }),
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
        variables: {
          input: { bonusPeriodId: 'pi-1', country: null, page: { page: 0, pageSize: 250 } },
        },
        fetchPolicy: 'network-only',
      }),
    );
  });

  it('passes the selected country to the export query in backend format', async () => {
    mockApollo.query.mockReturnValueOnce(makePage([makeItem()], true));

    await svc.export(makeBonusPeriod(), 'excel', null, 'Ghana');

    expect(mockApollo.query).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          input: {
            bonusPeriodId: 'pi-1',
            country: 'GHANA',
            page: { page: 0, pageSize: 250 },
          },
        },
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
      input: { bonusPeriodId: 'pi-1', country: null, page: { page: 0, pageSize: 250 } },
    });
    expect(mockApollo.query.mock.calls[1][0].variables).toEqual({
      input: { bonusPeriodId: 'pi-1', country: null, page: { page: 1, pageSize: 250 } },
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

  describe('outdated warning', () => {
    const warning = 'Warning: these results may be outdated.';

    beforeEach(() => addRow.mockReturnValue({}));

    it('adds a Warning sheet after the data sheet', async () => {
      mockApollo.query.mockReturnValueOnce(makePage([makeItem()], true));
      await svc.export(makeBonusPeriod(), 'excel', warning);
      expect(mockWb.addWorksheet.mock.calls.map((c: string[]) => c[0])).toEqual([
        'Utilization bonus',
        'Warning',
      ]);
      expect(addRow).toHaveBeenCalledWith([warning]);
    });

    it('keeps the data sheet rows the same with or without a warning', async () => {
      mockApollo.query.mockReturnValue(makePage([makeItem()], true));
      await svc.export(makeBonusPeriod(), 'excel');
      const without = addRow.mock.calls.map((c: unknown[]) => c[0]);
      addRow.mockClear();
      await svc.export(makeBonusPeriod(), 'excel', warning);
      const withWarning = addRow.mock.calls.map((c: unknown[]) => c[0]);
      expect(withWarning.slice(0, without.length)).toEqual(without);
    });

    it('adds no Warning sheet when there is no warning', async () => {
      mockApollo.query.mockReturnValueOnce(makePage([makeItem()], true));
      await svc.export(makeBonusPeriod(), 'excel', null);
      expect(mockWb.addWorksheet).toHaveBeenCalledTimes(1);
    });

    it('prints the warning above the table in the pdf and moves the table down', async () => {
      const doc = {
        setFontSize: vi.fn(),
        setFont: vi.fn(),
        setTextColor: vi.fn(),
        text: vi.fn(),
        setPage: vi.fn(),
        getNumberOfPages: vi.fn().mockReturnValue(1),
        internal: { pageSize: { width: 297, height: 210 } },
        save: vi.fn(),
      };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      vi.spyOn(svc, 'createPdf').mockReturnValue(doc as any);
      const tableSpy = vi.spyOn(svc, 'runAutoTable').mockImplementation(() => undefined);
      mockApollo.query.mockReturnValueOnce(makePage([makeItem()], true));
      await svc.export(makeBonusPeriod(), 'pdf', warning);
      expect(doc.text).toHaveBeenCalledWith(warning, 14, 27, { maxWidth: 269 });
      expect(doc.setTextColor).toHaveBeenCalledWith(185, 28, 28);
      expect(tableSpy.mock.calls[0][1].startY).toBeGreaterThan(27);
    });

    it('leaves the pdf layout as it was when there is no warning', async () => {
      const doc = {
        setFontSize: vi.fn(),
        setFont: vi.fn(),
        setTextColor: vi.fn(),
        text: vi.fn(),
        setPage: vi.fn(),
        getNumberOfPages: vi.fn().mockReturnValue(1),
        internal: { pageSize: { width: 297, height: 210 } },
        save: vi.fn(),
      };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      vi.spyOn(svc, 'createPdf').mockReturnValue(doc as any);
      const tableSpy = vi.spyOn(svc, 'runAutoTable').mockImplementation(() => undefined);
      mockApollo.query.mockReturnValueOnce(makePage([makeItem()], true));
      await svc.export(makeBonusPeriod(), 'pdf');
      expect(doc.setTextColor).not.toHaveBeenCalled();
      expect(tableSpy.mock.calls[0][1].startY).toBe(26);
    });
  });

  describe('pdf format', () => {
    const makeDoc = () => ({
      setFontSize: vi.fn(),
      setFont: vi.fn(),
      setTextColor: vi.fn(),
      text: vi.fn(),
      setPage: vi.fn(),
      getNumberOfPages: vi.fn().mockReturnValue(2),
      internal: { pageSize: { width: 297, height: 210 } },
      save: vi.fn(),
    });

    const setup = () => {
      const doc = makeDoc();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      vi.spyOn(svc, 'createPdf').mockReturnValue(doc as any);
      const tableSpy = vi.spyOn(svc, 'runAutoTable').mockImplementation(() => undefined);
      return { doc, tableSpy };
    };

    it('builds a landscape pdf with every row and saves it as .pdf', async () => {
      const { doc, tableSpy } = setup();
      mockApollo.query.mockReturnValueOnce(makePage([makeItem()], true));

      await svc.export(makeBonusPeriod({ code: 'bp-7' }), 'pdf');

      expect(svc.createPdf).toHaveBeenCalledWith({ orientation: 'landscape' });
      expect(doc.text).toHaveBeenCalledWith('Utilization Period: bp-7', 14, 21);
      const opts = tableSpy.mock.calls[0][1];
      expect(opts.head).toEqual([UTILIZATION_BONUS_EXPORT_HEADERS]);
      expect(opts.body).toHaveLength(1);
      expect((opts.body as unknown[][])[0].slice(0, 2)).toEqual(['emp-1', 'Jane Doe']);
      expect(doc.save).toHaveBeenCalledWith('utilization-bonus-bp-7.pdf');
      expect(mockSaveFile).not.toHaveBeenCalled();
    });

    it('numbers every page', async () => {
      const { doc } = setup();
      mockApollo.query.mockReturnValueOnce(makePage([makeItem()], true));

      await svc.export(makeBonusPeriod(), 'pdf');

      expect(doc.setPage).toHaveBeenCalledTimes(2);
      expect(doc.text).toHaveBeenCalledWith('Page 2 of 2', 283, 204, { align: 'right' });
    });

    it('shows a message row when there is no data', async () => {
      const { tableSpy } = setup();
      mockApollo.query.mockReturnValueOnce(makePage([], true));

      await svc.export(makeBonusPeriod(), 'pdf');

      expect(tableSpy.mock.calls[0][1].body).toEqual([['No utilization bonus data to export.']]);
    });

    it('collects every page of results before building the pdf', async () => {
      const { tableSpy } = setup();
      mockApollo.query
        .mockReturnValueOnce(makePage([makeItem({ employeeId: 'a' })], false))
        .mockReturnValueOnce(makePage([makeItem({ employeeId: 'b' })], true));

      await svc.export(makeBonusPeriod(), 'pdf');

      expect(mockApollo.query).toHaveBeenCalledTimes(2);
      expect(tableSpy.mock.calls[0][1].body).toHaveLength(2);
    });

    it('still defaults to Excel when no format is given', async () => {
      mockApollo.query.mockReturnValueOnce(makePage([], true));

      await svc.export(makeBonusPeriod());

      expect(mockSaveFile).toHaveBeenCalledWith(expect.any(Blob), 'utilization-bonus-pi-1.xlsx');
    });
  });
});
