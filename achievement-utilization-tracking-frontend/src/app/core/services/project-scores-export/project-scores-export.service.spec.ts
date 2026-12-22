import { TestBed } from '@angular/core/testing';
import type { ProjectScoresExportModel } from '@helpers/project-scores-export.utils';
import { ProjectScoresExportService } from './project-scores-export.service';

const makeModel = (
  overrides: Partial<ProjectScoresExportModel> = {},
): ProjectScoresExportModel => ({
  fileBaseName: 'pi-achievement-PI-1-5-Mar-2026',
  title: 'Project Scores Report',
  metadataRows: [['PI Period', 'PI-1']],
  headers: ['Project', 'Quality', 'Target Achievement', 'Calculation Date'],
  rows: [['Alpha', 90, 85, '1 Mar 2026']],
  isEmpty: false,
  ...overrides,
});

describe('ProjectScoresExportService', () => {
  let service: ProjectScoresExportService;
  let saveSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ProjectScoresExportService);
    saveSpy = vi.spyOn(service, 'saveFile').mockImplementation(() => undefined);
  });

  describe('exportAsExcel', () => {
    it('saves a valid .xlsx workbook containing the scores', async () => {
      await service.exportAsExcel(makeModel());

      expect(saveSpy).toHaveBeenCalledTimes(1);
      const [blob, filename] = saveSpy.mock.calls[0] as [Blob, string];
      expect(filename).toBe('pi-achievement-PI-1-5-Mar-2026.xlsx');
      expect(blob.type).toContain('spreadsheetml.sheet');
      const bytes = new Uint8Array(await blob.arrayBuffer());
      // .xlsx files are zip archives ("PK").
      expect([bytes[0], bytes[1]]).toEqual([0x50, 0x4b]);
    });

    it('keeps scores numeric in the worksheet', async () => {
      const wb = service.createWorkbook();
      vi.spyOn(service, 'createWorkbook').mockReturnValue(wb);
      await service.exportAsExcel(makeModel());

      const ws = wb.getWorksheet('Project Scores')!;
      const dataRow = ws.getRow(ws.rowCount);
      expect(dataRow.getCell(2).value).toBe(90);
      expect(dataRow.getCell(3).value).toBe(85);
    });

    it('writes a message row when there are no scores', async () => {
      const wb = service.createWorkbook();
      vi.spyOn(service, 'createWorkbook').mockReturnValue(wb);
      await service.exportAsExcel(makeModel({ rows: [], isEmpty: true }));

      const ws = wb.getWorksheet('Project Scores')!;
      expect(ws.getRow(ws.rowCount).getCell(1).value).toBe('No project scores to export.');
    });
  });

  describe('exportAsPdf', () => {
    const makeDoc = () => ({
      setFontSize: vi.fn(),
      setFont: vi.fn(),
      text: vi.fn(),
      setPage: vi.fn(),
      getNumberOfPages: vi.fn().mockReturnValue(2),
      internal: { pageSize: { width: 297, height: 210 } },
      save: vi.fn(),
    });

    const setup = () => {
      const doc = makeDoc();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      vi.spyOn(service, 'createPdf').mockReturnValue(doc as any);
      const tableSpy = vi.spyOn(service, 'runAutoTable').mockImplementation(() => undefined);
      return { doc, tableSpy };
    };

    it('creates a landscape pdf with the title, metadata and table', () => {
      const { doc, tableSpy } = setup();
      service.exportAsPdf(makeModel());

      expect(service.createPdf).toHaveBeenCalledWith({ orientation: 'landscape' });
      expect(doc.text).toHaveBeenCalledWith('Project Scores Report', 14, 14);
      expect(doc.text).toHaveBeenCalledWith('PI Period: PI-1', 14, 21);
      const opts = tableSpy.mock.calls[0][1];
      expect(opts.head).toEqual([makeModel().headers]);
      expect(opts.body).toEqual([['Alpha', 90, 85, '1 Mar 2026']]);
      expect(doc.save).toHaveBeenCalledWith('pi-achievement-PI-1-5-Mar-2026.pdf');
    });

    it('numbers every page in the footer', () => {
      const { doc } = setup();
      service.exportAsPdf(makeModel());

      expect(doc.setPage).toHaveBeenCalledTimes(2);
      expect(doc.text).toHaveBeenCalledWith('Page 2 of 2', 283, 204, { align: 'right' });
    });

    it('shows a message row when there are no scores', () => {
      const { tableSpy } = setup();
      service.exportAsPdf(makeModel({ rows: [], isEmpty: true }));

      expect(tableSpy.mock.calls[0][1].body).toEqual([['No project scores to export.']]);
    });

    it('shrinks the font for wide tables', () => {
      const { tableSpy } = setup();
      const headers = Array.from({ length: 14 }, (_, i) => `H${i}`);
      service.exportAsPdf(makeModel({ headers }));

      expect(tableSpy.mock.calls[0][1].styles?.fontSize).toBe(6);
    });
  });
});
