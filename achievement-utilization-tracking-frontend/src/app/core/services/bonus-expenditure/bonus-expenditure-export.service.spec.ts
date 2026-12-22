import { TestBed } from '@angular/core/testing';
import { BonusExpenditureExportService } from './bonus-expenditure-export.service';
import { SeniorityLevel } from '@core/types/seniority-level.types';
import type { BonusExpenditureDetail, BonusExportPayload } from '@core/types/dashboard.types';
// ── Shared fake implementations ───────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const makeMockWs = (): any => ({
  addRow: vi.fn().mockReturnValue({ font: {}, fill: {} }),
  getColumn: vi.fn().mockReturnValue({ width: 0 }),
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const makeMockWb = (ws = makeMockWs()): any => ({
  creator: '',
  addWorksheet: vi.fn().mockReturnValue(ws),
  xlsx: { writeBuffer: vi.fn().mockResolvedValue(new ArrayBuffer(8)) },
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const makeMockDoc = (): any => ({
  setFontSize: vi.fn(),
  setFont: vi.fn(),
  text: vi.fn(),
  addPage: vi.fn(),
  save: vi.fn(),
});

// ── Test data helpers ──────────────────────────────────────────────────────────

const makeDetail = (monthHeaders = ['Jan', 'Feb']): BonusExpenditureDetail => ({
  monthHeaders,
  groups: [
    {
      category: 'CLIENT',
      categoryLabel: 'Client Billable',
      rows: [
        { id: 'r-1', level: SeniorityLevel.Expert, counts: [1, 2], piTotal: 3 },
        { id: 'r-2', level: SeniorityLevel.Associate, counts: [0, 1], piTotal: 1 },
      ],
      subtotalCounts: [1, 3],
      subtotalPiTotal: 4,
    },
    {
      category: 'INTERNAL',
      categoryLabel: 'Internal',
      rows: [{ id: 'r-3', level: SeniorityLevel.Principal, counts: [2, 0], piTotal: 2 }],
      subtotalCounts: [2, 0],
      subtotalPiTotal: 2,
    },
  ],
  grandTotalCounts: [3, 3],
  grandTotalPiTotal: 6,
});

const makePayload = (overrides: Partial<BonusExportPayload> = {}): BonusExportPayload => ({
  periodKind: 'PI',
  periodCode: 'PI 25.1',
  period: 'January - March',
  country: 'Ghana',
  headcountDetail: makeDetail(),
  fteDetail: makeDetail(),
  maxAmountDetail: makeDetail(),
  ...overrides,
});

// ── Suite ──────────────────────────────────────────────────────────────────────

describe('BonusExpenditureExportService', () => {
  let svc: BonusExpenditureExportService;

  // Per-test spies — set up in beforeEach so they are fresh for every test.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let mockWb: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let mockDoc: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let mockAutoTable: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let mockSaveFile: any;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    svc = TestBed.inject(BonusExpenditureExportService);

    mockWb = makeMockWb();
    mockDoc = makeMockDoc();
    mockAutoTable = vi.fn();
    mockSaveFile = vi.fn();

    vi.spyOn(svc, 'createWorkbook').mockReturnValue(mockWb);
    vi.spyOn(svc, 'createPdf').mockReturnValue(mockDoc);
    vi.spyOn(svc, 'runAutoTable').mockImplementation(mockAutoTable);
    vi.spyOn(svc, 'saveFile').mockImplementation(mockSaveFile);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ── exportAsExcel ────────────────────────────────────────────────────────────

  describe('exportAsExcel()', () => {
    it('calls saveFile with an xlsx filename derived from periodCode and country', async () => {
      await svc.exportAsExcel(makePayload());
      expect(mockSaveFile).toHaveBeenCalledOnce();
      expect(mockSaveFile.mock.calls[0][1]).toBe('bonus-expenditure-PI-25.1-Ghana.xlsx');
    });

    it('replaces spaces with dashes in the xlsx filename', async () => {
      await svc.exportAsExcel(makePayload({ periodCode: 'PI 2025 Q1', country: 'South Africa' }));
      expect(mockSaveFile.mock.calls[0][1]).toBe('bonus-expenditure-PI-2025-Q1-South-Africa.xlsx');
    });

    it('creates three worksheets — Headcount, Bonus FTE, Max Bonus Amount', async () => {
      await svc.exportAsExcel(makePayload());
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const names = mockWb.addWorksheet.mock.calls.map((c: any) => c[0]);
      expect(names).toEqual(['Headcount', 'Bonus FTE', 'Max Bonus Amount']);
    });

    it('creates one Max Amount worksheet per country when every country is exported', async () => {
      await svc.exportAsExcel(
        makePayload({
          country: 'All Countries',
          maxAmountCountryDetails: [
            { country: 'GHANA', label: 'Ghana (GHS)', detail: makeDetail() },
            { country: 'RWANDA', label: 'Rwanda (RF)', detail: makeDetail() },
          ],
        }),
      );
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const names = mockWb.addWorksheet.mock.calls.map((c: any) => c[0]);
      expect(names).toEqual([
        'Headcount',
        'Bonus FTE',
        'Max Amount (Ghana)',
        'Max Amount (Rwanda)',
      ]);
    });

    it('passes a spreadsheetml Blob to saveFile', async () => {
      await svc.exportAsExcel(makePayload());
      const blob = mockSaveFile.mock.calls[0][0] as Blob;
      expect(blob).toBeInstanceOf(Blob);
      expect(blob.type).toContain('spreadsheetml');
    });

    it('adds at least 10 rows to the first worksheet', async () => {
      await svc.exportAsExcel(makePayload());
      const ws = mockWb.addWorksheet.mock.results[0].value;
      expect(ws.addRow.mock.calls.length).toBeGreaterThan(10);
    });

    it('sets column widths on each worksheet', async () => {
      await svc.exportAsExcel(makePayload());
      const ws = mockWb.addWorksheet.mock.results[0].value;
      expect(ws.getColumn).toHaveBeenCalled();
    });

    it('calls createWorkbook()', async () => {
      await svc.exportAsExcel(makePayload());
      expect(svc.createWorkbook).toHaveBeenCalled();
    });

    it('labels the period row "Bonus Period" and has no totals column for a BP export', async () => {
      await svc.exportAsExcel(makePayload({ periodKind: 'BP', periodCode: 'BP-26.1' }));
      const ws = mockWb.addWorksheet.mock.results[0].value;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const rows = ws.addRow.mock.calls.map((c: any) => c[0]);
      expect(rows).toContainEqual([`Bonus Period: BP-26.1 (${'January - March'})`]);
      expect(rows).toContainEqual(['Project Type', 'Position', 'Jan', 'Feb']);
    });
  });

  describe('PI TOTAL column', () => {
    it('keeps the "PI TOTAL" column in a PI Excel export', async () => {
      await svc.exportAsExcel(makePayload({ periodKind: 'PI' }));
      const ws = mockWb.addWorksheet.mock.results[0].value;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const rows = ws.addRow.mock.calls.map((c: any) => c[0]);
      expect(rows).toContainEqual(['Project Type', 'Position', 'Jan', 'Feb', 'PI TOTAL']);
    });
  });

  // ── exportAsPdf ──────────────────────────────────────────────────────────────

  describe('exportAsPdf()', () => {
    it('saves with a pdf filename derived from periodCode and country', () => {
      svc.exportAsPdf(makePayload());
      expect(mockDoc.save).toHaveBeenCalledWith('bonus-expenditure-PI-25.1-Ghana.pdf');
    });

    it('replaces spaces with dashes in the pdf filename', () => {
      svc.exportAsPdf(makePayload({ periodCode: 'PI 2025 Q1', country: 'South Africa' }));
      expect(mockDoc.save).toHaveBeenCalledWith('bonus-expenditure-PI-2025-Q1-South-Africa.pdf');
    });

    it('creates a landscape jsPDF document', () => {
      svc.exportAsPdf(makePayload());
      expect(svc.createPdf).toHaveBeenCalledWith({ orientation: 'landscape' });
    });

    it('calls addPage twice for 3 sheets', () => {
      svc.exportAsPdf(makePayload());
      expect(mockDoc.addPage).toHaveBeenCalledTimes(2);
    });

    it('calls runAutoTable once per sheet (3 times)', () => {
      svc.exportAsPdf(makePayload());
      expect(svc.runAutoTable).toHaveBeenCalledTimes(3);
    });

    it('passes head and body to runAutoTable', () => {
      svc.exportAsPdf(makePayload());
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const [, opts] = (svc.runAutoTable as any).mock.calls[0];
      expect(opts).toHaveProperty('head');
      expect(opts).toHaveProperty('body');
    });

    it('renders the report title and section title text for each sheet', () => {
      svc.exportAsPdf(makePayload());
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const texts = mockDoc.text.mock.calls.map((c: any) => c[0]);
      expect(texts).toContain('Bonus Expenditure Report');
      expect(texts).toContain('Headcount by Position');
      expect(texts).toContain('Bonus FTE by Position');
      expect(texts).toContain('Max Bonus Amount by Position');
    });

    it('includes the PI code and date range in the PDF header metadata', () => {
      svc.exportAsPdf(makePayload());
      const doc = mockDoc;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const metaLine = doc.text.mock.calls.find((c: any) => String(c[0]).startsWith('PI Period:'));
      expect(metaLine).toBeDefined();
      expect(metaLine![0]).toContain('PI 25.1');
      expect(metaLine![0]).toContain('January - March');
    });

    it('labels the header metadata "Bonus Period" and has no totals column for a BP export', () => {
      svc.exportAsPdf(makePayload({ periodKind: 'BP', periodCode: 'BP-26.1' }));
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const metaLine = mockDoc.text.mock.calls.find((c: any) =>
        String(c[0]).startsWith('Bonus Period:'),
      );
      expect(metaLine).toBeDefined();
      expect(metaLine![0]).toContain('BP-26.1');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const [, opts] = (svc.runAutoTable as any).mock.calls[0];
      expect(opts.head[0]).not.toContain('BP TOTAL');
      expect(opts.head[0]).toEqual(['Project Type', 'Position', 'Jan', 'Feb']);
    });

    it('didParseCell marks group header rows as bolditalic', () => {
      svc.exportAsPdf(makePayload());
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const [, opts] = (svc.runAutoTable as any).mock.calls[0];
      const cell = { styles: {} as Record<string, unknown> };
      /* eslint-disable @typescript-eslint/no-explicit-any */
      opts.didParseCell!({
        row: { raw: ['Client Billable', '', ''] },
        column: { index: 0 },
        cell,
      } as any);
      /* eslint-enable @typescript-eslint/no-explicit-any */
      expect(cell.styles['fontStyle']).toBe('bolditalic');
      expect(cell.styles['fillColor']).toEqual([245, 247, 250]);
    });

    it('didParseCell marks Subtotal rows as bold', () => {
      svc.exportAsPdf(makePayload());
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const [, opts] = (svc.runAutoTable as any).mock.calls[0];
      const cell = { styles: {} as Record<string, unknown> };
      /* eslint-disable @typescript-eslint/no-explicit-any */
      opts.didParseCell!({ row: { raw: ['Subtotal', '', ''] }, column: { index: 0 }, cell } as any);
      /* eslint-enable @typescript-eslint/no-explicit-any */
      expect(cell.styles['fontStyle']).toBe('bold');
      expect(cell.styles['fillColor']).toEqual([238, 240, 246]);
    });

    it('didParseCell marks Grand Total rows as bold with a dark fill', () => {
      svc.exportAsPdf(makePayload());
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const [, opts] = (svc.runAutoTable as any).mock.calls[0];
      const cell = { styles: {} as Record<string, unknown> };
      /* eslint-disable @typescript-eslint/no-explicit-any */
      opts.didParseCell!({
        row: { raw: ['Grand Total', '', ''] },
        column: { index: 0 },
        cell,
      } as any);
      /* eslint-enable @typescript-eslint/no-explicit-any */
      expect(cell.styles['fontStyle']).toBe('bold');
      expect(cell.styles['fillColor']).toEqual([216, 222, 238]);
    });

    it('didParseCell does not style a plain data cell', () => {
      svc.exportAsPdf(makePayload());
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const [, opts] = (svc.runAutoTable as any).mock.calls[0];
      const cell = { styles: {} as Record<string, unknown> };
      /* eslint-disable @typescript-eslint/no-explicit-any */
      opts.didParseCell!({ row: { raw: ['', 'Expert', '1'] }, column: { index: 1 }, cell } as any);
      /* eslint-enable @typescript-eslint/no-explicit-any */
      expect(cell.styles['fontStyle']).toBeUndefined();
    });
  });

  // ── exportAsCsv ──────────────────────────────────────────────────────────────

  describe('exportAsCsv()', () => {
    it('calls saveFile with a csv filename', () => {
      svc.exportAsCsv(makePayload());
      expect(mockSaveFile.mock.calls[0][1]).toBe('bonus-expenditure-PI-25.1-Ghana.csv');
    });

    it('replaces spaces with dashes in the csv filename', () => {
      svc.exportAsCsv(makePayload({ periodCode: 'PI 2025 Q1', country: 'South Africa' }));
      expect(mockSaveFile.mock.calls[0][1]).toBe('bonus-expenditure-PI-2025-Q1-South-Africa.csv');
    });

    it('passes a text/csv Blob to saveFile', () => {
      svc.exportAsCsv(makePayload());
      const blob = mockSaveFile.mock.calls[0][0] as Blob;
      expect(blob).toBeInstanceOf(Blob);
      expect(blob.type).toContain('text/csv');
    });

    it('CSV includes the report title and section titles for all three sheets', async () => {
      svc.exportAsCsv(makePayload());
      const csv = await (mockSaveFile.mock.calls[0][0] as Blob).text();
      expect(csv).toContain('Bonus Expenditure Report');
      expect(csv).toContain('Headcount by Position');
      expect(csv).toContain('Bonus FTE by Position');
      expect(csv).toContain('Max Bonus Amount by Position');
    });

    it('CSV gives each country its own Max Amount section and country line', async () => {
      svc.exportAsCsv(
        makePayload({
          country: 'All Countries',
          maxAmountCountryDetails: [
            { country: 'GHANA', label: 'Ghana (GHS)', detail: makeDetail() },
            { country: 'RWANDA', label: 'Rwanda (RF)', detail: makeDetail() },
          ],
        }),
      );
      const csv = await (mockSaveFile.mock.calls[0][0] as Blob).text();
      expect(csv).toContain('Max Bonus Amount by Position. Ghana (GHS)');
      expect(csv).toContain('Max Bonus Amount by Position. Rwanda (RF)');
      expect(csv).toContain('"Country","Ghana (GHS)"');
      expect(csv).toContain('"Country","Rwanda (RF)"');
      expect(csv).toContain('"Country","All Countries"');
    });

    it('CSV includes the PI code and date range under the "PI Period" label', async () => {
      svc.exportAsCsv(makePayload({ periodCode: 'PI-TEST', period: 'April - June' }));
      const csv = await (mockSaveFile.mock.calls[0][0] as Blob).text();
      expect(csv).toContain('"PI Period"');
      expect(csv).toContain('PI-TEST');
      expect(csv).toContain('April - June');
    });

    it('CSV includes the BP code and date range under the "Bonus Period" label for a BP export', async () => {
      svc.exportAsCsv(
        makePayload({ periodKind: 'BP', periodCode: 'BP-26.1', period: 'April - June' }),
      );
      const csv = await (mockSaveFile.mock.calls[0][0] as Blob).text();
      expect(csv).toContain('"Bonus Period"');
      expect(csv).toContain('BP-26.1');
      expect(csv).not.toContain('BP TOTAL');
      expect(csv).not.toContain('PI TOTAL');
    });

    it('CSV includes Grand Total and Subtotal rows', async () => {
      svc.exportAsCsv(makePayload());
      const csv = await (mockSaveFile.mock.calls[0][0] as Blob).text();
      expect(csv).toContain('Grand Total');
      expect(csv).toContain('Subtotal');
    });

    it('CSV includes position labels from SENIORITY_BADGE_CONFIG', async () => {
      svc.exportAsCsv(makePayload());
      const csv = await (mockSaveFile.mock.calls[0][0] as Blob).text();
      expect(csv).toContain('Expert');
      expect(csv).toContain('Associate');
    });

    it('escapes double-quotes inside cell values', async () => {
      const detail = makeDetail();
      detail.groups[0].categoryLabel = 'A "quoted" label';
      svc.exportAsCsv(
        makePayload({ headcountDetail: detail, fteDetail: detail, maxAmountDetail: detail }),
      );
      const csv = await (mockSaveFile.mock.calls[0][0] as Blob).text();
      expect(csv).toContain('A ""quoted"" label');
    });
  });

  // ── positionLabel fallback ────────────────────────────────────────────────────

  describe('positionLabel fallback', () => {
    it('falls back to String(level) for an unrecognised seniority level', async () => {
      const unknownLevel = 'UNKNOWN_LEVEL' as SeniorityLevel;
      const detail: BonusExpenditureDetail = {
        monthHeaders: ['Jan'],
        groups: [
          {
            category: 'X',
            categoryLabel: 'X',
            rows: [{ id: 'r', level: unknownLevel, counts: [1], piTotal: 1 }],
            subtotalCounts: [1],
            subtotalPiTotal: 1,
          },
        ],
        grandTotalCounts: [1],
        grandTotalPiTotal: 1,
      };
      svc.exportAsCsv(
        makePayload({ headcountDetail: detail, fteDetail: detail, maxAmountDetail: detail }),
      );
      const csv = await (mockSaveFile.mock.calls[0][0] as Blob).text();
      expect(csv).toContain('UNKNOWN_LEVEL');
    });
  });
});
