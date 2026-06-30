import { vi } from 'vitest';

// ── Library mocks ─────────────────────────────────────────────────────────────

vi.mock('file-saver', () => ({
  saveAs: vi.fn(),
}));

vi.mock('exceljs', () => {
  const mockWs = {
    addRow: vi.fn().mockReturnValue({ font: {}, fill: {} }),
    getColumn: vi.fn().mockReturnValue({ width: 0 }),
  };
  const mockWb = {
    creator: '',
    addWorksheet: vi.fn().mockReturnValue(mockWs),
    xlsx: { writeBuffer: vi.fn().mockResolvedValue(new ArrayBuffer(8)) },
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const WorkbookCtor = vi.fn().mockImplementation(function (this: any) {
    Object.assign(this, mockWb);
  });

  // ExcelJS is a CJS package. Vitest resolves `import ExcelJS from 'exceljs'`
  // differently on Node 20 (Jenkins) vs Node 26+ (local):
  //   Node 20 → ExcelJS === module.exports  (Workbook lives at root)
  //   Node 26 → ExcelJS === module.exports.default  (Workbook under .default)
  // Exposing Workbook at both levels keeps the mock environment-agnostic.
  return {
    default: { Workbook: WorkbookCtor },
    Workbook: WorkbookCtor,
  };
});

vi.mock('jspdf', () => {
  const mockDoc = {
    setFontSize: vi.fn(),
    setFont: vi.fn(),
    text: vi.fn(),
    addPage: vi.fn(),
    save: vi.fn(),
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const jsPDFCtor = vi.fn().mockImplementation(function (this: any) {
    Object.assign(this, mockDoc);
  });

  // jsPDF is a CJS package — same Node 20 vs 26 interop concern as exceljs.
  // Expose the constructor at both default and root so the mock works on
  // Jenkins (Node 20) and local (Node 26) without change.
  return {
    default: jsPDFCtor,
    jsPDF: jsPDFCtor,
  };
});

// Mock autoTable as a direct spy function matching its default import footprint.
// Returning __esModule: true ensures Vitest treats this as an ES module and
// binds `import autoTable from 'jspdf-autotable'` to the `default` export on
// both Node 20 (Jenkins) and Node 26+ (local).
vi.mock('jspdf-autotable', () => {
  const fn = vi.fn();
  return {
    default: fn,
    __esModule: true,
  };
});

// ── Standard imports ──────────────────────────────────────────────────────────

import { TestBed } from '@angular/core/testing';
import { saveAs } from 'file-saver';
import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { BonusExpenditureExportService } from './bonus-expenditure-export.service';
import { SeniorityLevel } from '@core/types/seniority-level.types';
import type { BonusExpenditureDetail, BonusExportPayload } from '@core/types/dashboard.types';

// ── Test helpers ──────────────────────────────────────────────────────────────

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
  piPeriodCode: 'PI 25.1',
  period: 'January - March',
  country: 'Ghana',
  headcountDetail: makeDetail(),
  fteDetail: makeDetail(),
  maxAmountDetail: makeDetail(),
  ...overrides,
});

// Access the workbook/doc instances created during the last export call.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const getLastWb = (): any => vi.mocked(ExcelJS.Workbook).mock.instances.at(-1);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const getLastDoc = (): any => vi.mocked(jsPDF).mock.instances.at(-1);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('BonusExpenditureExportService', () => {
  let svc: BonusExpenditureExportService;
  const mockSaveAs = vi.mocked(saveAs);

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({});
    svc = TestBed.inject(BonusExpenditureExportService);
  });

  // ── exportAsExcel ───────────────────────────────────────────────────────────

  describe('exportAsExcel()', () => {
    it('calls saveAs with an xlsx filename derived from piPeriodCode and country', async () => {
      await svc.exportAsExcel(makePayload());
      expect(mockSaveAs).toHaveBeenCalledOnce();
      expect(mockSaveAs.mock.calls[0][1]).toBe('bonus-expenditure-PI-25.1-Ghana.xlsx');
    });

    it('replaces spaces with dashes in the xlsx filename', async () => {
      await svc.exportAsExcel(makePayload({ piPeriodCode: 'PI 2025 Q1', country: 'South Africa' }));
      expect(mockSaveAs.mock.calls[0][1]).toBe('bonus-expenditure-PI-2025-Q1-South-Africa.xlsx');
    });

    it('creates three worksheets — Headcount, Bonus FTE, Max Bonus Amount', async () => {
      await svc.exportAsExcel(makePayload());
      const wb = getLastWb();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const names = wb.addWorksheet.mock.calls.map((c: any) => c[0]);
      expect(names).toEqual(['Headcount', 'Bonus FTE', 'Max Bonus Amount']);
    });

    it('passes a spreadsheetml Blob to saveAs', async () => {
      await svc.exportAsExcel(makePayload());
      const blob = mockSaveAs.mock.calls[0][0] as Blob;
      expect(blob).toBeInstanceOf(Blob);
      expect(blob.type).toContain('spreadsheetml');
    });

    it('adds at least 10 rows to the first worksheet', async () => {
      await svc.exportAsExcel(makePayload());
      const ws = getLastWb().addWorksheet.mock.results[0].value;
      expect(ws.addRow.mock.calls.length).toBeGreaterThan(10);
    });

    it('sets column widths on each worksheet', async () => {
      await svc.exportAsExcel(makePayload());
      const ws = getLastWb().addWorksheet.mock.results[0].value;
      expect(ws.getColumn).toHaveBeenCalled();
    });

    it('uses the ExcelJS Workbook constructor', async () => {
      await svc.exportAsExcel(makePayload());
      expect(ExcelJS.Workbook).toHaveBeenCalled();
    });
  });

  // ── exportAsPdf ─────────────────────────────────────────────────────────────

  describe('exportAsPdf()', () => {
    it('saves with a pdf filename derived from piPeriodCode and country', () => {
      svc.exportAsPdf(makePayload());
      expect(getLastDoc().save).toHaveBeenCalledWith('bonus-expenditure-PI-25.1-Ghana.pdf');
    });

    it('replaces spaces with dashes in the pdf filename', () => {
      svc.exportAsPdf(makePayload({ piPeriodCode: 'PI 2025 Q1', country: 'South Africa' }));
      expect(getLastDoc().save).toHaveBeenCalledWith(
        'bonus-expenditure-PI-2025-Q1-South-Africa.pdf',
      );
    });

    it('creates a landscape jsPDF document', () => {
      svc.exportAsPdf(makePayload());
      expect(jsPDF).toHaveBeenCalledWith({ orientation: 'landscape' });
    });

    it('calls addPage twice for 3 sheets', () => {
      svc.exportAsPdf(makePayload());
      expect(getLastDoc().addPage).toHaveBeenCalledTimes(2);
    });

    it('calls autoTable once per sheet (3 times)', () => {
      svc.exportAsPdf(makePayload());
      expect(autoTable).toHaveBeenCalledTimes(3);
    });

    it('passes head and body to autoTable', () => {
      svc.exportAsPdf(makePayload());
      const [, opts] = vi.mocked(autoTable).mock.calls[0];
      expect(opts).toHaveProperty('head');
      expect(opts).toHaveProperty('body');
    });

    it('renders the report title and section title text for each sheet', () => {
      svc.exportAsPdf(makePayload());
      const doc = getLastDoc();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const texts = doc.text.mock.calls.map((c: any) => c[0]);
      expect(texts).toContain('Bonus Expenditure Report');
      expect(texts).toContain('Headcount by Position');
      expect(texts).toContain('Bonus FTE by Position');
      expect(texts).toContain('Max Bonus Amount by Position');
    });

    it('includes the PI code and date range in the PDF header metadata', () => {
      svc.exportAsPdf(makePayload());
      const doc = getLastDoc();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const metaLine = doc.text.mock.calls.find((c: any) => String(c[0]).startsWith('PI Period:'));
      expect(metaLine).toBeDefined();
      expect(metaLine![0]).toContain('PI 25.1');
      expect(metaLine![0]).toContain('January - March');
    });

    it('didParseCell marks group header rows as bolditalic', () => {
      svc.exportAsPdf(makePayload());
      const [, opts] = vi.mocked(autoTable).mock.calls[0];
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
      const [, opts] = vi.mocked(autoTable).mock.calls[0];
      const cell = { styles: {} as Record<string, unknown> };
      /* eslint-disable @typescript-eslint/no-explicit-any */
      opts.didParseCell!({ row: { raw: ['Subtotal', '', ''] }, column: { index: 0 }, cell } as any);
      /* eslint-enable @typescript-eslint/no-explicit-any */
      expect(cell.styles['fontStyle']).toBe('bold');
      expect(cell.styles['fillColor']).toEqual([238, 240, 246]);
    });

    it('didParseCell marks Grand Total rows as bold with a dark fill', () => {
      svc.exportAsPdf(makePayload());
      const [, opts] = vi.mocked(autoTable).mock.calls[0];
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
      const [, opts] = vi.mocked(autoTable).mock.calls[0];
      const cell = { styles: {} as Record<string, unknown> };
      /* eslint-disable @typescript-eslint/no-explicit-any */
      opts.didParseCell!({ row: { raw: ['', 'Expert', '1'] }, column: { index: 1 }, cell } as any);
      /* eslint-enable @typescript-eslint/no-explicit-any */
      expect(cell.styles['fontStyle']).toBeUndefined();
    });
  });

  // ── exportAsCsv ─────────────────────────────────────────────────────────────

  describe('exportAsCsv()', () => {
    it('calls saveAs with a csv filename', () => {
      svc.exportAsCsv(makePayload());
      expect(mockSaveAs.mock.calls[0][1]).toBe('bonus-expenditure-PI-25.1-Ghana.csv');
    });

    it('replaces spaces with dashes in the csv filename', () => {
      svc.exportAsCsv(makePayload({ piPeriodCode: 'PI 2025 Q1', country: 'South Africa' }));
      expect(mockSaveAs.mock.calls[0][1]).toBe('bonus-expenditure-PI-2025-Q1-South-Africa.csv');
    });

    it('passes a text/csv Blob to saveAs', () => {
      svc.exportAsCsv(makePayload());
      const blob = mockSaveAs.mock.calls[0][0] as Blob;
      expect(blob).toBeInstanceOf(Blob);
      expect(blob.type).toContain('text/csv');
    });

    it('CSV includes the report title and section titles for all three sheets', async () => {
      svc.exportAsCsv(makePayload());
      const csv = await (mockSaveAs.mock.calls[0][0] as Blob).text();
      expect(csv).toContain('Bonus Expenditure Report');
      expect(csv).toContain('Headcount by Position');
      expect(csv).toContain('Bonus FTE by Position');
      expect(csv).toContain('Max Bonus Amount by Position');
    });

    it('CSV includes the PI code and date range under the "PI Period" label', async () => {
      svc.exportAsCsv(makePayload({ piPeriodCode: 'PI-TEST', period: 'April - June' }));
      const csv = await (mockSaveAs.mock.calls[0][0] as Blob).text();
      expect(csv).toContain('"PI Period"');
      expect(csv).toContain('PI-TEST');
      expect(csv).toContain('April - June');
    });

    it('CSV includes Grand Total and Subtotal rows', async () => {
      svc.exportAsCsv(makePayload());
      const csv = await (mockSaveAs.mock.calls[0][0] as Blob).text();
      expect(csv).toContain('Grand Total');
      expect(csv).toContain('Subtotal');
    });

    it('CSV includes position labels from SENIORITY_BADGE_CONFIG', async () => {
      svc.exportAsCsv(makePayload());
      const csv = await (mockSaveAs.mock.calls[0][0] as Blob).text();
      expect(csv).toContain('Expert');
      expect(csv).toContain('Associate');
    });

    it('escapes double-quotes inside cell values', async () => {
      const detail = makeDetail();
      detail.groups[0].categoryLabel = 'A "quoted" label';
      svc.exportAsCsv(
        makePayload({ headcountDetail: detail, fteDetail: detail, maxAmountDetail: detail }),
      );
      const csv = await (mockSaveAs.mock.calls[0][0] as Blob).text();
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
      const csv = await (mockSaveAs.mock.calls[0][0] as Blob).text();
      expect(csv).toContain('UNKNOWN_LEVEL');
    });
  });
});
