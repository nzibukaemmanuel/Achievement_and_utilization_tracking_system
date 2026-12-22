import { TestBed } from '@angular/core/testing';
import { BonusScoresExportService } from './bonus-scores-export.service';
import type { BonusScoresExportPayload } from '@core/types/bonus-scores.types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const makeMockWs = (): any => ({
  addRow: vi.fn().mockReturnValue({ font: {}, fill: {} }),
  getColumn: vi.fn().mockReturnValue({ width: 0 }),
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const makeMockWb = (): any => {
  const sheets: Record<string, ReturnType<typeof makeMockWs>> = {};
  return {
    creator: '',
    sheets,
    addWorksheet: vi.fn((name: string) => {
      sheets[name] = makeMockWs();
      return sheets[name];
    }),
    xlsx: { writeBuffer: vi.fn().mockResolvedValue(new ArrayBuffer(8)) },
  };
};

const makePayload = (over: Partial<BonusScoresExportPayload> = {}): BonusScoresExportPayload => ({
  periodCode: 'BP1',
  periodLabel: 'BP1 (Jan–Mar)',
  appliedFilters: [],
  rows: [
    {
      employeeName: 'Ama Mensah',
      project: 'Alpha',
      position: 'Senior Associate',
      country: 'Ghana',
      bonusScore: '85.00%',
    },
  ],
  warnings: [],
  generatedAt: '26/11/2026',
  ...over,
});

const warning = {
  employeeName: 'John Doe',
  project: 'Beta',
  reason: 'No Clock-IT hours logged',
  action: 'Sync Clock-IT data',
  dates: '01/2025',
};

describe('BonusScoresExportService', () => {
  let service: BonusScoresExportService;
  let wb: ReturnType<typeof makeMockWb>;
  let saveFile: ReturnType<typeof vi.fn<(blob: Blob, filename: string) => void>>;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(BonusScoresExportService);
    wb = makeMockWb();
    saveFile = vi.fn<(blob: Blob, filename: string) => void>();
    vi.spyOn(service, 'createWorkbook').mockReturnValue(wb);
    vi.spyOn(service, 'saveFile').mockImplementation(saveFile);
  });

  afterEach(() => vi.restoreAllMocks());

  const rowsOf = (sheet: string): unknown[][] =>
    wb.sheets[sheet].addRow.mock.calls.map((c: unknown[][]) => c[0]);

  describe('exportAsExcel()', () => {
    it('saves an .xlsx named after the bonus period', async () => {
      await service.exportAsExcel(makePayload());
      expect(saveFile).toHaveBeenCalledTimes(1);
      const [blob, name] = saveFile.mock.calls[0];
      expect(name).toBe('bonus-scores-BP1.xlsx');
      expect((blob as Blob).type).toContain('spreadsheetml');
    });

    it('writes the column headers and one row per bonus score', async () => {
      await service.exportAsExcel(makePayload());
      const rows = rowsOf('Bonus Scores');
      expect(rows).toContainEqual([
        'Employee Name',
        'Project',
        'Position',
        'Country',
        'Bonus Score',
      ]);
      expect(rows).toContainEqual(['Ama Mensah', 'Alpha', 'Senior Associate', 'Ghana', '85.00%']);
    });

    it('states the bonus period and the applied filters', async () => {
      await service.exportAsExcel(makePayload({ appliedFilters: ['Country: Ghana'] }));
      const rows = rowsOf('Bonus Scores');
      expect(rows).toContainEqual(['Bonus Period: BP1 (Jan–Mar)']);
      expect(rows).toContainEqual(['Filters: Country: Ghana']);
    });

    it('says there are no filters or warnings when there are none, and adds no Warnings sheet', async () => {
      await service.exportAsExcel(makePayload());
      const rows = rowsOf('Bonus Scores');
      expect(rows).toContainEqual(['Filters: None']);
      expect(rows).toContainEqual(['Calculation warnings: None']);
      expect(wb.sheets['Warnings']).toBeUndefined();
    });

    it('adds a Warnings sheet listing every warning', async () => {
      await service.exportAsExcel(makePayload({ warnings: [warning] }));
      expect(rowsOf('Bonus Scores')).toContainEqual([
        'Calculation warnings: 1 (listed on the Warnings sheet)',
      ]);
      const rows = rowsOf('Warnings');
      expect(rows).toContainEqual([
        'Employee Name',
        'Project',
        'Warning',
        'Suggested Action',
        'Dates',
      ]);
      expect(rows).toContainEqual([
        'John Doe',
        'Beta',
        'No Clock-IT hours logged',
        'Sync Clock-IT data',
        '01/2025',
      ]);
    });

    it('sets the workbook creator', async () => {
      await service.exportAsExcel(makePayload());
      expect(wb.creator).toBe('Achievement Tracker');
    });

    it('rejects when the workbook cannot be written, saving nothing', async () => {
      wb.xlsx.writeBuffer.mockRejectedValueOnce(new Error('boom'));
      await expect(service.exportAsExcel(makePayload())).rejects.toThrow('boom');
      expect(saveFile).not.toHaveBeenCalled();
    });
  });

  describe('exportAsPdf()', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const makeDoc = (): any => ({
      setFontSize: vi.fn(),
      setFont: vi.fn(),
      text: vi.fn(),
      addPage: vi.fn(),
    });
    let doc: ReturnType<typeof makeDoc>;
    let runAutoTable: ReturnType<typeof vi.spyOn>;
    let savePdf: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      doc = makeDoc();
      vi.spyOn(service, 'createPdf').mockReturnValue(doc);
      runAutoTable = vi.spyOn(service, 'runAutoTable').mockImplementation(() => undefined);
      savePdf = vi.spyOn(service, 'savePdf').mockImplementation(() => undefined);
    });

    const texts = (): string[] => doc.text.mock.calls.map((c: unknown[]) => String(c[0]));

    it('saves a .pdf named after the bonus period', () => {
      service.exportAsPdf(makePayload());
      expect(savePdf).toHaveBeenCalledWith(doc, 'bonus-scores-BP1.pdf');
    });

    it('prints the period, filters and a warnings summary', () => {
      service.exportAsPdf(makePayload({ appliedFilters: ['Country: Ghana'] }));
      expect(texts()).toEqual(
        expect.arrayContaining([
          'Bonus Scores Report',
          'Bonus Period: BP1 (Jan–Mar)',
          'Filters: Country: Ghana',
          'Calculation warnings: None',
        ]),
      );
    });

    it('tables the bonus scores under the column headers', () => {
      service.exportAsPdf(makePayload());
      expect(runAutoTable).toHaveBeenCalledTimes(1);
      const opts = runAutoTable.mock.calls[0][1];
      expect(opts.head).toEqual([
        ['Employee Name', 'Project', 'Position', 'Country', 'Bonus Score'],
      ]);
      expect(opts.body).toEqual([['Ama Mensah', 'Alpha', 'Senior Associate', 'Ghana', '85.00%']]);
    });

    it('shows a message instead of an empty table when there are no rows', () => {
      service.exportAsPdf(makePayload({ rows: [] }));
      expect(runAutoTable.mock.calls[0][1].body).toEqual([['No bonus scores to export.']]);
    });

    it('adds no warnings page when there are no warnings', () => {
      service.exportAsPdf(makePayload());
      expect(doc.addPage).not.toHaveBeenCalled();
    });

    it('puts the warnings on their own page', () => {
      service.exportAsPdf(makePayload({ warnings: [warning] }));
      expect(doc.addPage).toHaveBeenCalledTimes(1);
      expect(texts()).toContain('Calculation Warnings');
      expect(texts()).toContain('Calculation warnings: 1 (listed on the Warnings page)');
      expect(runAutoTable).toHaveBeenCalledTimes(2);
      expect(runAutoTable.mock.calls[1][1].body).toEqual([
        ['John Doe', 'Beta', 'No Clock-IT hours logged', 'Sync Clock-IT data', '01/2025'],
      ]);
    });
  });

  describe('export()', () => {
    it('builds an Excel file for the excel format', async () => {
      await service.export(makePayload(), 'excel');
      expect(saveFile).toHaveBeenCalledTimes(1);
    });

    it('builds a PDF for the pdf format', async () => {
      const pdf = vi.spyOn(service, 'exportAsPdf').mockImplementation(() => undefined);
      await service.export(makePayload(), 'pdf');
      expect(pdf).toHaveBeenCalledTimes(1);
      expect(saveFile).not.toHaveBeenCalled();
    });
  });
});
