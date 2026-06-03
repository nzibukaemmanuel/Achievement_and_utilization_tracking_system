import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TableComponent } from './table.component';
import type { TableColumn, TableRowAction, TableStatusConfig } from './table.component';

type Row = { id: string; name: string; status: string };

const makeRow = (overrides: Partial<Row> = {}): Row => ({
  id: 'r-1',
  name: 'Alpha',
  status: 'Active',
  ...overrides,
});

describe('TableComponent', () => {
  const create = (items: Row[] = [], columns: TableColumn<Row>[] = []) => {
    const fixture = TestBed.createComponent(TableComponent<Row>);
    fixture.componentRef.setInput('items', items);
    fixture.componentRef.setInput('columns', columns);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TableComponent],
      providers: [provideRouter([])],
    });
  });

  afterEach(() => vi.clearAllMocks());

  // ── getStatusClasses ──────────────────────────────────────────────────────────

  describe('getStatusClasses()', () => {
    it('returns empty string when statusConfig is null', () => {
      const fixture = create();
      const result = fixture.componentInstance['getStatusClasses'](makeRow());
      expect(result).toBe('');
    });

    it('returns activeClasses when value matches activeValue', () => {
      const fixture = create();
      fixture.componentRef.setInput('statusConfig', {
        value: (item: Row) => item.status,
        activeValue: 'Active',
        activeClasses: 'text-green-500',
        inactiveClasses: 'text-red-500',
      } satisfies TableStatusConfig<Row>);
      fixture.detectChanges();
      const result = fixture.componentInstance['getStatusClasses'](makeRow({ status: 'Active' }));
      expect(result).toBe('text-green-500');
    });

    it('returns inactiveClasses when value does not match activeValue', () => {
      const fixture = create();
      fixture.componentRef.setInput('statusConfig', {
        value: (item: Row) => item.status,
        activeValue: 'Active',
        activeClasses: 'text-green-500',
        inactiveClasses: 'text-red-500',
      } satisfies TableStatusConfig<Row>);
      fixture.detectChanges();
      const result = fixture.componentInstance['getStatusClasses'](makeRow({ status: 'Inactive' }));
      expect(result).toBe('text-red-500');
    });

    it('uses classesMap when provided and value is in map', () => {
      const fixture = create();
      fixture.componentRef.setInput('statusConfig', {
        value: (item: Row) => item.status,
        activeValue: 'Active',
        activeClasses: 'text-green-500',
        inactiveClasses: 'text-gray-500',
        classesMap: { Active: 'bg-green-100', 'On Leave': 'bg-yellow-100' },
      } satisfies TableStatusConfig<Row>);
      fixture.detectChanges();
      const result = fixture.componentInstance['getStatusClasses'](makeRow({ status: 'Active' }));
      expect(result).toBe('bg-green-100');
    });

    it('falls back to inactiveClasses when classesMap does not have the value', () => {
      const fixture = create();
      fixture.componentRef.setInput('statusConfig', {
        value: (item: Row) => item.status,
        activeValue: 'Active',
        activeClasses: 'text-green-500',
        inactiveClasses: 'text-gray-500',
        classesMap: { Active: 'bg-green-100' },
      } satisfies TableStatusConfig<Row>);
      fixture.detectChanges();
      const result = fixture.componentInstance['getStatusClasses'](makeRow({ status: 'Unknown' }));
      expect(result).toBe('text-gray-500');
    });
  });

  // ── visibleActions ────────────────────────────────────────────────────────────

  describe('visibleActions()', () => {
    it('includes actions without a show guard', () => {
      const fixture = create();
      const action: TableRowAction<Row> = { label: 'Edit', handler: vi.fn() };
      fixture.componentRef.setInput('rowActions', [action]);
      fixture.detectChanges();
      const visible = fixture.componentInstance['visibleActions'](makeRow());
      expect(visible).toContain(action);
    });

    it('includes actions whose show(item) returns true', () => {
      const fixture = create();
      const action: TableRowAction<Row> = {
        label: 'Delete',
        handler: vi.fn(),
        show: () => true,
      };
      fixture.componentRef.setInput('rowActions', [action]);
      fixture.detectChanges();
      const visible = fixture.componentInstance['visibleActions'](makeRow());
      expect(visible).toContain(action);
    });

    it('excludes actions whose show(item) returns false', () => {
      const fixture = create();
      const action: TableRowAction<Row> = {
        label: 'Delete',
        handler: vi.fn(),
        show: () => false,
      };
      fixture.componentRef.setInput('rowActions', [action]);
      fixture.detectChanges();
      const visible = fixture.componentInstance['visibleActions'](makeRow());
      expect(visible).not.toContain(action);
    });
  });

  // ── columnHeaderFirst ─────────────────────────────────────────────────────────

  describe('columnHeaderFirst()', () => {
    it('returns first word of a two-word header', () => {
      const fixture = create();
      expect(fixture.componentInstance['columnHeaderFirst']('PI Objectives')).toBe('PI');
    });

    it('returns the single word for a one-word header', () => {
      const fixture = create();
      expect(fixture.componentInstance['columnHeaderFirst']('single')).toBe('single');
    });

    it('returns first two words for a four-word header', () => {
      const fixture = create();
      expect(fixture.componentInstance['columnHeaderFirst']('A B C D')).toBe('A B');
    });

    it('returns first two words for a three-word header', () => {
      const fixture = create();
      expect(fixture.componentInstance['columnHeaderFirst']('One Two Three')).toBe('One Two');
    });
  });

  // ── columnHeaderSecond ────────────────────────────────────────────────────────

  describe('columnHeaderSecond()', () => {
    it('returns second word of a two-word header', () => {
      const fixture = create();
      expect(fixture.componentInstance['columnHeaderSecond']('PI Objectives')).toBe('Objectives');
    });

    it('returns empty string for a one-word header', () => {
      const fixture = create();
      expect(fixture.componentInstance['columnHeaderSecond']('single')).toBe('');
    });

    it('returns last two words for a four-word header', () => {
      const fixture = create();
      expect(fixture.componentInstance['columnHeaderSecond']('A B C D')).toBe('C D');
    });
  });

  // ── colClass ──────────────────────────────────────────────────────────────────

  describe('colClass()', () => {
    it('returns the colWidth when set on the column', () => {
      const fixture = create();
      const col: TableColumn<Row> = {
        header: 'Name',
        cell: (r) => r.name,
        colWidth: 'w-1/4',
      };
      expect(fixture.componentInstance['colClass'](col)).toBe('w-1/4');
    });

    it('returns w-1/3 when colWidth is not set', () => {
      const fixture = create();
      const col: TableColumn<Row> = { header: 'Name', cell: (r) => r.name };
      expect(fixture.componentInstance['colClass'](col)).toBe('w-1/3');
    });
  });

  // ── getCell ───────────────────────────────────────────────────────────────────

  describe('getCell()', () => {
    it('returns empty string for a template column', () => {
      const fixture = create();
      const col = {
        kind: 'template' as const,
        header: 'Actions',
        templateRef: {} as never,
      };
      expect(fixture.componentInstance['getCell'](col, makeRow())).toBe('');
    });

    it('returns the cell value for a text column', () => {
      const fixture = create();
      const col: TableColumn<Row> = { header: 'Name', cell: (r) => r.name };
      expect(fixture.componentInstance['getCell'](col, makeRow({ name: 'Bravo' }))).toBe('Bravo');
    });
  });

  // ── getTemplateRef ────────────────────────────────────────────────────────────

  describe('getTemplateRef()', () => {
    it('returns the templateRef for a template column', () => {
      const fixture = create();
      const ref = {} as never;
      const col = { kind: 'template' as const, header: 'T', templateRef: ref };
      expect(fixture.componentInstance['getTemplateRef'](col)).toBe(ref);
    });

    it('returns null for a text column', () => {
      const fixture = create();
      const col: TableColumn<Row> = { header: 'Name', cell: (r) => r.name };
      expect(fixture.componentInstance['getTemplateRef'](col)).toBeNull();
    });
  });

  // ── getIcon ───────────────────────────────────────────────────────────────────

  describe('getIcon()', () => {
    it('returns the icon for an icon-text column', () => {
      const fixture = create();
      const col = {
        kind: 'icon-text' as const,
        header: 'Status',
        cell: (r: Row) => r.status,
        icon: 'check' as const,
      };
      expect(fixture.componentInstance['getIcon'](col)).toBe('check');
    });

    it('returns null for a text column', () => {
      const fixture = create();
      const col: TableColumn<Row> = { header: 'Name', cell: (r) => r.name };
      expect(fixture.componentInstance['getIcon'](col)).toBeNull();
    });
  });

  // ── callIconClick ─────────────────────────────────────────────────────────────

  describe('callIconClick()', () => {
    it('calls onIconClick when column is icon-text and handler is defined', () => {
      const fixture = create();
      const handler = vi.fn();
      const col = {
        kind: 'icon-text' as const,
        header: 'Status',
        cell: (r: Row) => r.status,
        icon: 'check' as const,
        onIconClick: handler,
      };
      const row = makeRow();
      const event = new MouseEvent('click');
      fixture.componentInstance['callIconClick'](col, row, event);
      expect(handler).toHaveBeenCalledWith(row, event);
    });

    it('does not throw when icon-text column has no onIconClick', () => {
      const fixture = create();
      const col = {
        kind: 'icon-text' as const,
        header: 'Status',
        cell: (r: Row) => r.status,
        icon: 'check' as const,
      };
      expect(() =>
        fixture.componentInstance['callIconClick'](col, makeRow(), new MouseEvent('click')),
      ).not.toThrow();
    });

    it('does not throw when column is not icon-text', () => {
      const fixture = create();
      const col: TableColumn<Row> = { header: 'Name', cell: (r) => r.name };
      expect(() =>
        fixture.componentInstance['callIconClick'](col, makeRow(), new MouseEvent('click')),
      ).not.toThrow();
    });
  });

  // ── trackById ─────────────────────────────────────────────────────────────────

  describe('trackById()', () => {
    it('returns item.id', () => {
      const fixture = create();
      expect(fixture.componentInstance['trackById'](0, makeRow({ id: 'row-42' }))).toBe('row-42');
    });
  });

  // ── onRowClick ────────────────────────────────────────────────────────────────

  describe('onRowClick()', () => {
    it('emits rowClick when clickable is true', () => {
      const fixture = create();
      fixture.componentRef.setInput('clickable', true);
      fixture.detectChanges();
      const emitted: Row[] = [];
      fixture.componentInstance.rowClick.subscribe((r) => emitted.push(r));
      const row = makeRow();
      fixture.componentInstance['onRowClick'](row);
      expect(emitted).toHaveLength(1);
      expect(emitted[0]).toBe(row);
    });

    it('does not emit rowClick when clickable is false', () => {
      const fixture = create();
      fixture.componentRef.setInput('clickable', false);
      fixture.detectChanges();
      const emitted: Row[] = [];
      fixture.componentInstance.rowClick.subscribe((r) => emitted.push(r));
      fixture.componentInstance['onRowClick'](makeRow());
      expect(emitted).toHaveLength(0);
    });
  });
});
