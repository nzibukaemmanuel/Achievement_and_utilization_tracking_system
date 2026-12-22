import { Component, TemplateRef, ViewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TableComponent } from './table.component';
import type {
  GroupedDynamicDetail,
  TableColumn,
  TableGroup,
  TableRowAction,
  TableStatusConfig,
} from './table.component';

type Row = { id: string; name: string; status: string };

const makeRow = (overrides: Partial<Row> = {}): Row => ({
  id: 'r-1',
  name: 'Alpha',
  status: 'Active',
  ...overrides,
});

@Component({
  template: `<ng-template #tpl let-item>{{ item.name }} expanded</ng-template>`,
})
class TemplateHostComponent {
  @ViewChild('tpl', { static: true }) public tpl!: TemplateRef<{ $implicit: Row }>;
}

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

  describe('getTemplateContext()', () => {
    it('passes the item and the column context to a template column', () => {
      const fixture = create();
      const item = makeRow();
      const col = {
        kind: 'template' as const,
        header: 'T',
        templateRef: {} as never,
        context: { column: 'Title' },
      };
      expect(fixture.componentInstance['getTemplateContext'](col, item)).toEqual({
        $implicit: item,
        column: 'Title',
      });
    });

    it('passes only the item when the template column has no context', () => {
      const fixture = create();
      const item = makeRow();
      const col = { kind: 'template' as const, header: 'T', templateRef: {} as never };
      expect(fixture.componentInstance['getTemplateContext'](col, item)).toEqual({
        $implicit: item,
      });
    });

    it('keeps $implicit as the item even if the context tries to set it', () => {
      const fixture = create();
      const item = makeRow();
      const col = {
        kind: 'template' as const,
        header: 'T',
        templateRef: {} as never,
        context: { $implicit: 'other' },
      };
      expect(fixture.componentInstance['getTemplateContext'](col, item).$implicit).toBe(item);
    });
  });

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

    it('returns the index as a string when trackRowsByIndex is true', () => {
      const fixture = create();
      fixture.componentRef.setInput('trackRowsByIndex', true);
      fixture.detectChanges();
      expect(fixture.componentInstance['trackById'](3, makeRow({ id: 'row-42' }))).toBe('3');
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

  // ── DOM rendering: empty state ───────────────────────────────────────────────

  describe('empty state (DOM)', () => {
    it('renders the emptyMessage row spanning all columns when items is empty', () => {
      const fixture = create([], [{ header: 'Name', cell: (r: Row) => r.name }]);
      fixture.componentRef.setInput('emptyMessage', 'No rows found');
      fixture.detectChanges();
      const cell = fixture.nativeElement.querySelector('tbody tr td');
      expect(cell.textContent).toContain('No rows found');
      expect(cell.getAttribute('colspan')).toBe('1');
    });

    it('does not render an empty-message row when emptyMessage is not set', () => {
      const fixture = create([], [{ header: 'Name', cell: (r: Row) => r.name }]);
      fixture.detectChanges();
      const rows = fixture.nativeElement.querySelectorAll('tbody tr');
      expect(rows.length).toBe(0);
    });

    it('does not render the empty-message row when there are items', () => {
      const fixture = create([makeRow()], [{ header: 'Name', cell: (r: Row) => r.name }]);
      fixture.componentRef.setInput('emptyMessage', 'No rows found');
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).not.toContain('No rows found');
    });
  });

  // ── DOM rendering: basic rows/columns ─────────────────────────────────────────

  describe('basic row/column rendering (DOM)', () => {
    it('renders one row per item and one header per column', () => {
      const fixture = create(
        [makeRow({ id: 'r-1', name: 'Alpha' }), makeRow({ id: 'r-2', name: 'Bravo' })],
        [{ header: 'Name', cell: (r: Row) => r.name }],
      );
      const headers = fixture.nativeElement.querySelectorAll('thead th');
      const rows = fixture.nativeElement.querySelectorAll('tbody tr');
      expect(headers.length).toBe(1);
      expect(headers[0].textContent.trim()).toBe('Name');
      expect(rows.length).toBe(2);
      expect(rows[0].textContent).toContain('Alpha');
      expect(rows[1].textContent).toContain('Bravo');
    });

    it('renders a split header as two separate spans', () => {
      const fixture = create(
        [],
        [{ header: 'PI Objectives', cell: (r: Row) => r.name, splitHeader: true }],
      );
      const spans = fixture.nativeElement.querySelectorAll('thead th span');
      expect(spans.length).toBe(2);
      expect(spans[0].textContent).toBe('PI');
      expect(spans[1].textContent).toBe('Objectives');
    });

    it('renders the title bar and Status/Actions headers when configured', () => {
      const fixture = create([], [{ header: 'Name', cell: (r: Row) => r.name }]);
      fixture.componentRef.setInput('title', 'My Table');
      fixture.componentRef.setInput('statusConfig', {
        value: (item: Row) => item.status,
        activeValue: 'Active',
        activeClasses: 'text-green-500',
        inactiveClasses: 'text-red-500',
      } satisfies TableStatusConfig<Row>);
      fixture.componentRef.setInput('rowActions', [
        { label: 'Edit', handler: vi.fn() } satisfies TableRowAction<Row>,
      ]);
      fixture.detectChanges();
      const heading = fixture.nativeElement.querySelector('h2');
      const headerTexts = Array.from(fixture.nativeElement.querySelectorAll('thead th')).map((th) =>
        (th as HTMLElement).textContent?.trim(),
      );
      expect(heading.textContent).toBe('My Table');
      expect(headerTexts).toContain('Status');
      expect(headerTexts).toContain('Actions');
    });

    it('renders footer cells row when footerCells is provided, bold when footerBold is set', () => {
      const fixture = create([], [{ header: 'Name', cell: (r: Row) => r.name }]);
      fixture.componentRef.setInput('footerCells', ['Total', '']);
      fixture.componentRef.setInput('footerBold', true);
      fixture.detectChanges();
      const footerCells = fixture.nativeElement.querySelectorAll('tbody tr:last-child td');
      expect(footerCells.length).toBe(2);
      expect(footerCells[0].textContent.trim()).toBe('Total');
      expect(footerCells[0].classList.contains('font-semibold')).toBe(true);
    });
  });

  // ── DOM rendering: column kinds ───────────────────────────────────────────────

  describe('column kind rendering (DOM)', () => {
    it('renders a badge column as a styled span', () => {
      const fixture = create(
        [makeRow()],
        [
          {
            kind: 'badge',
            header: 'Status',
            cell: () => ({ label: 'Active', classes: 'badge-active' }),
          },
        ],
      );
      const badge = fixture.nativeElement.querySelector('tbody td span');
      expect(badge.textContent.trim()).toBe('Active');
      expect(badge.classList.contains('badge-active')).toBe(true);
    });

    it('renders a boxed column inside a bordered div', () => {
      const fixture = create(
        [makeRow({ name: 'Boxed value' })],
        [{ kind: 'boxed', header: 'Name', cell: (r: Row) => r.name }],
      );
      const cellText = fixture.nativeElement.querySelector('tbody td div');
      expect(cellText.textContent.trim()).toBe('Boxed value');
    });

    it('renders an icon-text column with icon button when showIcon is undefined', () => {
      const handler = vi.fn();
      const fixture = create(
        [makeRow({ name: 'Item A' })],
        [
          {
            kind: 'icon-text',
            header: 'Name',
            cell: (r: Row) => r.name,
            icon: 'check',
            onIconClick: handler,
          },
        ],
      );
      const button = fixture.nativeElement.querySelector('tbody td button');
      expect(button).toBeTruthy();
      button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      fixture.detectChanges();
      expect(handler).toHaveBeenCalled();
    });

    it('hides the icon button on an icon-text column when showIcon(item) returns false', () => {
      const fixture = create(
        [makeRow({ name: 'Item A' })],
        [
          {
            kind: 'icon-text',
            header: 'Name',
            cell: (r: Row) => r.name,
            icon: 'check',
            showIcon: () => false,
          },
        ],
      );
      const button = fixture.nativeElement.querySelector('tbody td button');
      expect(button).toBeNull();
      expect(fixture.nativeElement.querySelector('tbody td').textContent).toContain('Item A');
    });

    it('renders a readonly score input when onInput is not provided', () => {
      const fixture = create([makeRow()], [{ kind: 'score', header: 'Score', cell: () => '7' }]);
      const input = fixture.nativeElement.querySelector('tbody td input');
      expect(input.readOnly).toBe(true);
      expect(input.value).toBe('7');
    });

    it('renders an editable score input and emits on input, shows error text', () => {
      const onInput = vi.fn();
      const fixture = create(
        [makeRow()],
        [
          {
            kind: 'score',
            header: 'Score',
            cell: () => '5',
            onInput,
            error: () => 'Invalid score',
          },
        ],
      );
      const input: HTMLInputElement = fixture.nativeElement.querySelector('tbody td input');
      expect(input.readOnly).toBe(false);
      input.value = '9';
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(onInput).toHaveBeenCalledWith(expect.objectContaining({ id: 'r-1' }), '9');
      const err = fixture.nativeElement.querySelector('tbody td p');
      expect(err.textContent).toContain('Invalid score');
    });

    it('renders the column placeholder on the editable score input', () => {
      const fixture = create(
        [makeRow()],
        [
          {
            kind: 'score',
            header: 'Score',
            cell: () => '',
            onInput: vi.fn(),
            placeholder: 'e.g., 85',
          },
        ],
      );
      const input: HTMLInputElement = fixture.nativeElement.querySelector('tbody td input');
      expect(input.placeholder).toBe('e.g., 85');
    });

    it('restricts the editable score input to numeric/percent keys, matching the Edit Project Scores modal', () => {
      const fixture = create(
        [makeRow()],
        [{ kind: 'score', header: 'Score', cell: () => '5', onInput: vi.fn() }],
      );
      const input: HTMLInputElement = fixture.nativeElement.querySelector('tbody td input');
      const letterEvent = new KeyboardEvent('keydown', { key: 'a', cancelable: true });
      input.dispatchEvent(letterEvent);
      expect(letterEvent.defaultPrevented).toBe(true);

      const digitEvent = new KeyboardEvent('keydown', { key: '5', cancelable: true });
      input.dispatchEvent(digitEvent);
      expect(digitEvent.defaultPrevented).toBe(false);

      const percentEvent = new KeyboardEvent('keydown', { key: '%', cancelable: true });
      input.dispatchEvent(percentEvent);
      expect(percentEvent.defaultPrevented).toBe(false);
    });

    it('renders an editable text input for the editing row and emits cellEdit/cellEditCommit', () => {
      const fixture = create(
        [makeRow()],
        [{ header: 'Name', cell: (r: Row) => r.name, editable: true }],
      );
      fixture.componentRef.setInput('editingRowId', 'r-1');
      fixture.componentRef.setInput('editPlaceholder', 'Enter name');
      fixture.detectChanges();

      const editSpy = vi.fn();
      const commitSpy = vi.fn();
      fixture.componentInstance.cellEdit.subscribe(editSpy);
      fixture.componentInstance.cellEditCommit.subscribe(commitSpy);

      const input: HTMLInputElement = fixture.nativeElement.querySelector('tbody td input');
      expect(input.placeholder).toBe('Enter name');
      input.value = 'Changed';
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(editSpy).toHaveBeenCalledWith({ id: 'r-1', value: 'Changed' });

      input.dispatchEvent(new Event('blur'));
      expect(commitSpy).toHaveBeenCalled();
    });

    it('renders a plain truncated span for a default text column', () => {
      const fixture = create(
        [makeRow({ name: 'Plain text' })],
        [{ header: 'Name', cell: (r: Row) => r.name }],
      );
      const span = fixture.nativeElement.querySelector('tbody td span');
      expect(span.textContent.trim()).toBe('Plain text');
    });

    it('renders a custom template column via ngTemplateOutlet', () => {
      const hostFixture = TestBed.createComponent(TemplateHostComponent);
      hostFixture.detectChanges();
      const fixture = create(
        [makeRow({ name: 'Templated' })],
        [{ kind: 'template', header: 'Custom', templateRef: hostFixture.componentInstance.tpl }],
      );
      expect(fixture.nativeElement.textContent).toContain('Templated expanded');
    });
  });

  // ── DOM rendering: row click / clickable ──────────────────────────────────────

  describe('row click (DOM)', () => {
    it('emits rowClick with the clicked item when clickable is true', () => {
      const fixture = create(
        [makeRow({ id: 'r-1' }), makeRow({ id: 'r-2' })],
        [{ header: 'Name', cell: (r: Row) => r.name }],
      );
      fixture.componentRef.setInput('clickable', true);
      fixture.detectChanges();
      const emitted: Row[] = [];
      fixture.componentInstance.rowClick.subscribe((r) => emitted.push(r));
      const rows = fixture.nativeElement.querySelectorAll('tbody tr');
      rows[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(emitted).toHaveLength(1);
      expect(emitted[0].id).toBe('r-2');
    });

    it('does not set tabindex on rows when not clickable and no expandRowTemplate', () => {
      const fixture = create([makeRow()], [{ header: 'Name', cell: (r: Row) => r.name }]);
      const row = fixture.nativeElement.querySelector('tbody tr');
      expect(row.hasAttribute('tabindex')).toBe(false);
    });

    it('sets tabindex="0" on rows when clickable is true', () => {
      const fixture = create([makeRow()], [{ header: 'Name', cell: (r: Row) => r.name }]);
      fixture.componentRef.setInput('clickable', true);
      fixture.detectChanges();
      const row = fixture.nativeElement.querySelector('tbody tr');
      expect(row.getAttribute('tabindex')).toBe('0');
    });
  });

  describe('rowClickable', () => {
    const open = makeRow({ id: 'r-open' });
    const closed = makeRow({ id: 'r-closed' });
    const setup = () => {
      const fixture = create([open, closed], [{ header: 'Name', cell: (r: Row) => r.name }]);
      fixture.componentRef.setInput('clickable', true);
      fixture.componentRef.setInput('rowClickable', (r: Row) => r.id === 'r-open');
      fixture.detectChanges();
      const emitted: Row[] = [];
      fixture.componentInstance.rowClick.subscribe((r) => emitted.push(r));
      const rows = fixture.nativeElement.querySelectorAll('tbody tr');
      return { rows, emitted };
    };

    it('emits rowClick only for the rows it allows', () => {
      const { rows, emitted } = setup();

      rows[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      rows[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));

      expect(emitted.map((r) => r.id)).toEqual(['r-open']);
    });

    it('ignores the keyboard on a row it does not allow', () => {
      const { rows, emitted } = setup();

      rows[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      rows[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

      expect(emitted.map((r) => r.id)).toEqual(['r-open']);
    });

    it('makes only the allowed rows focusable and shows the pointer on them', () => {
      const { rows } = setup();

      expect(rows[0].getAttribute('tabindex')).toBe('0');
      expect(rows[0].className).toContain('cursor-pointer');
      expect(rows[0].className).toContain('focus-visible:outline-2');
      expect(rows[1].hasAttribute('tabindex')).toBe(false);
      expect(rows[1].className).not.toContain('cursor-pointer');
    });
  });

  // ── DOM rendering: row selection ──────────────────────────────────────────────

  describe('row selection (DOM)', () => {
    const columns: TableColumn<Row>[] = [{ header: 'Name', cell: (r: Row) => r.name }];

    it('renders a checkbox column when selectable is true', () => {
      const fixture = create([makeRow()], columns);
      fixture.componentRef.setInput('selectable', true);
      fixture.detectChanges();
      const checkboxes = fixture.nativeElement.querySelectorAll('input[type="checkbox"]');
      // 1 select-all + 1 row checkbox
      expect(checkboxes.length).toBe(2);
    });

    it('emits selectionChange adding the id when an unselected row checkbox is toggled', () => {
      const fixture = create([makeRow({ id: 'r-1' }), makeRow({ id: 'r-2' })], columns);
      fixture.componentRef.setInput('selectable', true);
      fixture.componentRef.setInput('selectedIds', ['r-2']);
      fixture.detectChanges();
      const emitted: string[][] = [];
      fixture.componentInstance.selectionChange.subscribe((ids) => emitted.push(ids));
      const rowCheckboxes = fixture.nativeElement.querySelectorAll('tbody input[type="checkbox"]');
      rowCheckboxes[0].dispatchEvent(new Event('change'));
      expect(emitted).toHaveLength(1);
      expect(emitted[0].sort()).toEqual(['r-1', 'r-2']);
    });

    it('emits selectionChange removing the id when a selected row checkbox is toggled off', () => {
      const fixture = create([makeRow({ id: 'r-1' })], columns);
      fixture.componentRef.setInput('selectable', true);
      fixture.componentRef.setInput('selectedIds', ['r-1']);
      fixture.detectChanges();
      const emitted: string[][] = [];
      fixture.componentInstance.selectionChange.subscribe((ids) => emitted.push(ids));
      const rowCheckbox = fixture.nativeElement.querySelector('tbody input[type="checkbox"]');
      rowCheckbox.dispatchEvent(new Event('change'));
      expect(emitted).toHaveLength(1);
      expect(emitted[0]).toEqual([]);
    });

    it('does not toggle a disabled row checkbox and marks it disabled in the DOM', () => {
      const fixture = create([makeRow({ id: 'r-1' })], columns);
      fixture.componentRef.setInput('selectable', true);
      fixture.componentRef.setInput('disabledIds', ['r-1']);
      fixture.detectChanges();
      const emitted: string[][] = [];
      fixture.componentInstance.selectionChange.subscribe((ids) => emitted.push(ids));
      const rowCheckbox: HTMLInputElement = fixture.nativeElement.querySelector(
        'tbody input[type="checkbox"]',
      );
      expect(rowCheckbox.disabled).toBe(true);
      rowCheckbox.dispatchEvent(new Event('change'));
      expect(emitted).toHaveLength(0);
    });

    it('select-all checkbox selects all page items when none are selected', () => {
      const fixture = create([makeRow({ id: 'r-1' }), makeRow({ id: 'r-2' })], columns);
      fixture.componentRef.setInput('selectable', true);
      fixture.detectChanges();
      const emitted: string[][] = [];
      fixture.componentInstance.selectionChange.subscribe((ids) => emitted.push(ids));
      const selectAll = fixture.nativeElement.querySelector('thead input[type="checkbox"]');
      selectAll.dispatchEvent(new Event('change'));
      expect(emitted[0].sort()).toEqual(['r-1', 'r-2']);
    });

    it('select-all checkbox deselects all page items when all are selected', () => {
      const fixture = create([makeRow({ id: 'r-1' }), makeRow({ id: 'r-2' })], columns);
      fixture.componentRef.setInput('selectable', true);
      fixture.componentRef.setInput('selectedIds', ['r-1', 'r-2']);
      fixture.detectChanges();
      const emitted: string[][] = [];
      fixture.componentInstance.selectionChange.subscribe((ids) => emitted.push(ids));
      const selectAll = fixture.nativeElement.querySelector('thead input[type="checkbox"]');
      selectAll.dispatchEvent(new Event('change'));
      expect(emitted[0]).toEqual([]);
    });

    it('marks the select-all checkbox checked when all page items are selected', () => {
      const fixture = create([makeRow({ id: 'r-1' })], columns);
      fixture.componentRef.setInput('selectable', true);
      fixture.componentRef.setInput('selectedIds', ['r-1']);
      fixture.detectChanges();
      const selectAll: HTMLInputElement = fixture.nativeElement.querySelector(
        'thead input[type="checkbox"]',
      );
      expect(selectAll.checked).toBe(true);
    });

    it('marks the select-all checkbox indeterminate when some but not all page items are selected', () => {
      const fixture = create([makeRow({ id: 'r-1' }), makeRow({ id: 'r-2' })], columns);
      fixture.componentRef.setInput('selectable', true);
      fixture.componentRef.setInput('selectedIds', ['r-1']);
      fixture.detectChanges();
      const selectAll: HTMLInputElement = fixture.nativeElement.querySelector(
        'thead input[type="checkbox"]',
      );
      expect(selectAll.indeterminate).toBe(true);
      expect(selectAll.checked).toBe(false);
    });

    it('hides the select-all checkbox when showSelectAll is false, keeping row checkboxes usable', () => {
      const fixture = create([makeRow({ id: 'r-1' }), makeRow({ id: 'r-2' })], columns);
      fixture.componentRef.setInput('selectable', true);
      fixture.componentRef.setInput('showSelectAll', false);
      fixture.detectChanges();
      const headCheckbox = fixture.nativeElement.querySelector('thead input[type="checkbox"]');
      expect(headCheckbox).toBeNull();
      const rowCheckboxes = fixture.nativeElement.querySelectorAll('tbody input[type="checkbox"]');
      expect(rowCheckboxes.length).toBe(2);
      const emitted: string[][] = [];
      fixture.componentInstance.selectionChange.subscribe((ids) => emitted.push(ids));
      rowCheckboxes[0].dispatchEvent(new Event('change'));
      expect(emitted[0]).toEqual(['r-1']);
    });

    it('stops row click propagation when clicking the selection cell', () => {
      const fixture = create([makeRow({ id: 'r-1' })], columns);
      fixture.componentRef.setInput('selectable', true);
      fixture.componentRef.setInput('clickable', true);
      fixture.detectChanges();
      const emitted: Row[] = [];
      fixture.componentInstance.rowClick.subscribe((r) => emitted.push(r));
      const selectionCell = fixture.nativeElement.querySelector('tbody td');
      selectionCell.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(emitted).toHaveLength(0);
    });
  });

  // ── DOM rendering: row actions menu ───────────────────────────────────────────

  describe('row actions menu (DOM)', () => {
    const columns: TableColumn<Row>[] = [{ header: 'Name', cell: (r: Row) => r.name }];

    it('renders the ellipsis button when there are visible actions and emits menuToggle on click', () => {
      const fixture = create([makeRow({ id: 'r-1' })], columns);
      fixture.componentRef.setInput('rowActions', [
        { label: 'Edit', handler: vi.fn() } satisfies TableRowAction<Row>,
      ]);
      fixture.detectChanges();
      const toggled: string[] = [];
      fixture.componentInstance.menuToggle.subscribe((id) => toggled.push(id));
      const button = fixture.nativeElement.querySelector('tbody button[title="Actions"]');
      expect(button).toBeTruthy();
      button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(toggled).toEqual(['r-1']);
    });

    it('hides the ellipsis button when no actions are visible for the row', () => {
      const fixture = create([makeRow({ id: 'r-1' })], columns);
      fixture.componentRef.setInput('rowActions', [
        { label: 'Edit', handler: vi.fn(), show: () => false } satisfies TableRowAction<Row>,
      ]);
      fixture.detectChanges();
      const button = fixture.nativeElement.querySelector('tbody button[title="Actions"]');
      expect(button).toBeNull();
    });

    it('renders the dropdown menu with action buttons when openMenuId matches the row, and handler+menuClose fire on click', () => {
      const handler = vi.fn();
      const fixture = create([makeRow({ id: 'r-1' })], columns);
      fixture.componentRef.setInput('rowActions', [
        { label: 'Delete', handler } satisfies TableRowAction<Row>,
      ]);
      fixture.componentRef.setInput('openMenuId', 'r-1');
      fixture.detectChanges();
      const closeSpy = vi.fn();
      fixture.componentInstance.menuClose.subscribe(closeSpy);
      const menu = fixture.nativeElement.querySelector('[role="menu"]');
      expect(menu).toBeTruthy();
      const menuItem = menu.querySelector('button[role="menuitem"]');
      expect(menuItem.textContent.trim()).toBe('Delete');
      menuItem.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(handler).toHaveBeenCalledWith(expect.objectContaining({ id: 'r-1' }));
      expect(closeSpy).toHaveBeenCalled();
    });

    it('lists a disabled action as grayed out and does not run its handler or close the menu', () => {
      const handler = vi.fn();
      const fixture = create([makeRow({ id: 'r-1' })], columns);
      fixture.componentRef.setInput('rowActions', [
        { label: 'Delete', handler, disabled: () => true } satisfies TableRowAction<Row>,
      ]);
      fixture.componentRef.setInput('openMenuId', 'r-1');
      fixture.detectChanges();
      const closeSpy = vi.fn();
      fixture.componentInstance.menuClose.subscribe(closeSpy);
      const menuItem = fixture.nativeElement.querySelector('[role="menu"] button[role="menuitem"]');
      expect(menuItem.textContent.trim()).toBe('Delete');
      expect(menuItem.getAttribute('aria-disabled')).toBe('true');
      expect(menuItem.classList).toContain('text-brandDarkBlue-300');
      expect(menuItem.classList).toContain('cursor-not-allowed');
      menuItem.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(handler).not.toHaveBeenCalled();
      expect(closeSpy).not.toHaveBeenCalled();
    });

    it('shows the reason as a tooltip on a disabled action only', () => {
      const fixture = create([makeRow({ id: 'r-1' })], columns);
      fixture.componentRef.setInput('rowActions', [
        {
          label: 'Delete',
          handler: vi.fn(),
          disabled: () => true,
          disabledReason: () => 'Because',
        } satisfies TableRowAction<Row>,
        {
          label: 'Edit',
          handler: vi.fn(),
          disabled: () => false,
          disabledReason: () => 'Not shown',
        } satisfies TableRowAction<Row>,
      ]);
      fixture.componentRef.setInput('openMenuId', 'r-1');
      fixture.detectChanges();
      const items = fixture.nativeElement.querySelectorAll('[role="menu"] button[role="menuitem"]');
      expect(items[0].getAttribute('title')).toBe('Because');
      expect(items[1].hasAttribute('title')).toBe(false);
    });

    it('does not mark enabled actions as aria-disabled', () => {
      const fixture = create([makeRow({ id: 'r-1' })], columns);
      fixture.componentRef.setInput('rowActions', [
        { label: 'Delete', handler: vi.fn(), disabled: () => false } satisfies TableRowAction<Row>,
      ]);
      fixture.componentRef.setInput('openMenuId', 'r-1');
      fixture.detectChanges();
      const menuItem = fixture.nativeElement.querySelector('[role="menu"] button[role="menuitem"]');
      expect(menuItem.hasAttribute('aria-disabled')).toBe(false);
      expect(menuItem.classList).toContain('text-brandDarkBlue');
    });

    describe('menu placement', () => {
      const actions = (count: number): TableRowAction<Row>[] =>
        Array.from({ length: count }, (_, i) => ({ label: `Action ${i}`, handler: vi.fn() }));

      /** Clicks the row's ellipsis button as if it sat at the given spot, then opens its menu. */
      const openMenu = (count: number, rect: Partial<DOMRect>, tableBottom?: number) => {
        const fixture = create([makeRow({ id: 'r-1' })], columns);
        fixture.componentRef.setInput('rowActions', actions(count));
        fixture.detectChanges();
        const button = fixture.nativeElement.querySelector(
          'tbody button[title="Actions"]',
        ) as HTMLElement;
        vi.spyOn(button, 'getBoundingClientRect').mockReturnValue({
          left: 50,
          right: 80,
          ...rect,
        } as DOMRect);
        if (tableBottom !== undefined) {
          const table = button.closest('table') as HTMLElement;
          vi.spyOn(table, 'getBoundingClientRect').mockReturnValue({
            top: 0,
            bottom: tableBottom,
            height: tableBottom,
          } as DOMRect);
        }
        button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        fixture.componentRef.setInput('openMenuId', 'r-1');
        fixture.detectChanges();
        return {
          fixture,
          menu: fixture.nativeElement.querySelector('[role="menu"]') as HTMLElement,
        };
      };

      it('opens beneath the trigger when the whole menu fits below it', () => {
        const { menu } = openMenu(6, { top: 100, bottom: 130 });
        expect(menu.style.top).toBe('134px');
        expect(menu.style.bottom).toBe('auto');
      });

      it('opens above the trigger when a long menu does not fit below it', () => {
        const { menu } = openMenu(6, { top: 670, bottom: 700 });
        expect(menu.style.top).toBe('auto');
        expect(menu.style.bottom).toBe(`${window.innerHeight - 670 + 4}px`);
      });

      it('keeps a short menu beneath the trigger when it fits, even near the bottom', () => {
        const { menu } = openMenu(1, { top: 670, bottom: 700 });
        expect(menu.style.top).toBe('704px');
      });

      it('opens above the trigger when it would run past the end of the table', () => {
        // Fits on screen below the trigger, but would cover whatever sits under the table.
        const { menu } = openMenu(3, { top: 300, bottom: 330 }, 350);
        expect(menu.style.top).toBe('auto');
        expect(menu.style.bottom).toBe(`${window.innerHeight - 300 + 4}px`);
      });

      it('stays beneath the trigger when the menu ends inside the table', () => {
        const { menu } = openMenu(3, { top: 300, bottom: 330 }, 600);
        expect(menu.style.top).toBe('334px');
      });

      it('stays beneath the trigger when it runs past the table end but does not fit above', () => {
        const { menu } = openMenu(6, { top: 50, bottom: 80 }, 100);
        expect(menu.style.top).toBe('84px');
      });

      it('caps the menu to the room on its side and lets it scroll when it fits on neither', () => {
        const { menu } = openMenu(30, { top: 200, bottom: 230 });
        expect(menu.style.top).toBe('234px');
        expect(menu.style.maxHeight).toBe(`${window.innerHeight - 230 - 8}px`);
        expect(menu.classList).toContain('overflow-y-auto');
      });

      it('places the menu again from its real height once it is on the page', async () => {
        const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollHeight');
        Object.defineProperty(HTMLElement.prototype, 'scrollHeight', {
          configurable: true,
          get: () => 300,
        });
        try {
          // One item is estimated at 36px, which fits below; the measured 300px does not.
          const { fixture, menu } = openMenu(1, { top: 670, bottom: 700 });
          expect(menu.style.top).toBe('704px');
          await Promise.resolve();
          fixture.detectChanges();
          expect(menu.style.top).toBe('auto');
          expect(menu.style.bottom).toBe(`${window.innerHeight - 670 + 4}px`);
        } finally {
          if (original) Object.defineProperty(HTMLElement.prototype, 'scrollHeight', original);
        }
      });

      it('closes the open menu when the window is resized', () => {
        const { fixture } = openMenu(2, { top: 100, bottom: 130 });
        const closed = vi.fn();
        fixture.componentInstance.menuClose.subscribe(closed);
        window.dispatchEvent(new Event('resize'));
        expect(closed).toHaveBeenCalledTimes(1);
      });
    });

    it('does not render the dropdown menu when openMenuId does not match the row', () => {
      const fixture = create([makeRow({ id: 'r-1' })], columns);
      fixture.componentRef.setInput('rowActions', [
        { label: 'Delete', handler: vi.fn() } satisfies TableRowAction<Row>,
      ]);
      fixture.componentRef.setInput('openMenuId', 'other-id');
      fixture.detectChanges();
      const menu = fixture.nativeElement.querySelector('[role="menu"]');
      expect(menu).toBeNull();
    });
  });

  // ── DOM rendering: status column / chevron ────────────────────────────────────

  describe('status column and chevron (DOM)', () => {
    it('renders the status badge span with the classes from getStatusClasses', () => {
      const fixture = create(
        [makeRow({ status: 'Active' })],
        [{ header: 'Name', cell: (r: Row) => r.name }],
      );
      fixture.componentRef.setInput('statusConfig', {
        value: (item: Row) => item.status,
        activeValue: 'Active',
        activeClasses: 'text-green-500',
        inactiveClasses: 'text-red-500',
      } satisfies TableStatusConfig<Row>);
      fixture.detectChanges();
      const statusCell = fixture.nativeElement.querySelector('tbody td:last-child span');
      expect(statusCell.textContent.trim()).toBe('Active');
      expect(statusCell.classList.contains('text-green-500')).toBe(true);
    });

    it('renders a chevron icon column when showChevron is true', () => {
      const fixture = create([makeRow()], [{ header: 'Name', cell: (r: Row) => r.name }]);
      fixture.componentRef.setInput('showChevron', true);
      fixture.detectChanges();
      const chevronIcon = fixture.nativeElement.querySelector('tbody td auts-icon');
      expect(chevronIcon).toBeTruthy();
    });
  });

  // ── DOM rendering: expandable rows via expandRowTemplate ──────────────────────

  describe('expand row template (DOM)', () => {
    it('renders the expand row content when expandedRowId matches and expandRowTemplate is set', () => {
      const hostFixture = TestBed.createComponent(TemplateHostComponent);
      hostFixture.detectChanges();
      const fixture = create(
        [makeRow({ id: 'r-1', name: 'Alpha' })],
        [{ header: 'Name', cell: (r: Row) => r.name }],
      );
      fixture.componentRef.setInput('expandRowTemplate', hostFixture.componentInstance.tpl);
      fixture.componentRef.setInput('expandedRowId', 'r-1');
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('Alpha expanded');
    });

    it('does not render expand row content when expandedRowId does not match', () => {
      const hostFixture = TestBed.createComponent(TemplateHostComponent);
      hostFixture.detectChanges();
      const fixture = create(
        [makeRow({ id: 'r-1', name: 'Alpha' })],
        [{ header: 'Name', cell: (r: Row) => r.name }],
      );
      fixture.componentRef.setInput('expandRowTemplate', hostFixture.componentInstance.tpl);
      fixture.componentRef.setInput('expandedRowId', 'other-id');
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).not.toContain('expanded');
    });

    it('sets tabindex 0 on rows and emits rowClick on Enter/Space when expandRowTemplate is set (even if not clickable)', () => {
      const hostFixture = TestBed.createComponent(TemplateHostComponent);
      hostFixture.detectChanges();
      const fixture = create(
        [makeRow({ id: 'r-1' })],
        [{ header: 'Name', cell: (r: Row) => r.name }],
      );
      fixture.componentRef.setInput('expandRowTemplate', hostFixture.componentInstance.tpl);
      fixture.detectChanges();
      const emitted: Row[] = [];
      fixture.componentInstance.rowClick.subscribe((r) => emitted.push(r));
      const row = fixture.nativeElement.querySelector('tbody tr');
      expect(row.getAttribute('tabindex')).toBe('0');
      row.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      expect(emitted).toHaveLength(1);
    });
  });

  // ── DOM rendering: row error / success config ─────────────────────────────────

  describe('row error/success styling (DOM)', () => {
    it('applies error styling and renders an error detail row when rowErrorConfig returns messages', () => {
      const fixture = create(
        [makeRow({ id: 'r-1' })],
        [{ header: 'Name', cell: (r: Row) => r.name }],
      );
      fixture.componentRef.setInput('rowErrorConfig', (item: Row) =>
        item.id === 'r-1' ? ['Missing field', 'Invalid value'] : null,
      );
      fixture.detectChanges();
      const row = fixture.nativeElement.querySelector('tbody tr');
      expect(row.classList.contains('bg-brandError-50')).toBe(true);
      const errorRow = fixture.nativeElement.querySelectorAll('tbody tr')[1];
      expect(errorRow.textContent).toContain('Missing field');
      expect(errorRow.textContent).toContain('Invalid value');
    });

    it('applies success styling when rowSuccessConfig returns true and there is no error', () => {
      const fixture = create(
        [makeRow({ id: 'r-1' })],
        [{ header: 'Name', cell: (r: Row) => r.name }],
      );
      fixture.componentRef.setInput('rowSuccessConfig', () => true);
      fixture.detectChanges();
      const row = fixture.nativeElement.querySelector('tbody tr');
      expect(row.classList.contains('bg-brandSuccess-50')).toBe(true);
    });

    it('highlights the row matching rowHighlightId', () => {
      const fixture = create(
        [makeRow({ id: 'r-1' }), makeRow({ id: 'r-2' })],
        [{ header: 'Name', cell: (r: Row) => r.name }],
      );
      fixture.componentRef.setInput('rowHighlightId', 'r-2');
      fixture.detectChanges();
      const rows = fixture.nativeElement.querySelectorAll('tbody tr');
      expect(rows[0].classList.contains('bg-brandGray-50')).toBe(false);
      expect(rows[1].classList.contains('bg-brandGray-50')).toBe(true);
    });
  });

  // ── DOM rendering: grouped mode (groups input) ────────────────────────────────

  describe('grouped rows (DOM)', () => {
    const columns: TableColumn<Row>[] = [
      { header: 'Name', cell: (r: Row) => r.name },
      { header: 'Extra', cell: (r: Row) => r.status },
    ];

    it('renders one row per group using only the primary item', () => {
      const fixture = create([], columns);
      const groups: TableGroup<Row>[] = [
        {
          groupId: 'g-1',
          primary: makeRow({ id: 'r-1', name: 'Primary' }),
          extras: [makeRow({ id: 'r-2', name: 'Extra1', status: 'Extra-Status' })],
        },
      ];
      fixture.componentRef.setInput('groups', groups);
      fixture.detectChanges();

      const rows = fixture.nativeElement.querySelectorAll('tbody tr');
      expect(rows.length).toBe(1);
      expect(rows[0].textContent).toContain('Primary');
      expect(fixture.nativeElement.textContent).not.toContain('Extra-Status');
    });

    it('renders the emptyMessage row when groups is an empty array', () => {
      const fixture = create([], columns);
      fixture.componentRef.setInput('groups', []);
      fixture.componentRef.setInput('emptyMessage', 'No groups');
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('No groups');
    });

    it('emits rowClick with the group primary when clickable is true', () => {
      const fixture = create([], columns);
      const groups: TableGroup<Row>[] = [
        {
          groupId: 'g-1',
          primary: makeRow({ id: 'r-1', name: 'Primary' }),
          extras: [makeRow({ id: 'r-2', name: 'Extra1' })],
        },
      ];
      fixture.componentRef.setInput('groups', groups);
      fixture.componentRef.setInput('clickable', true);
      fixture.detectChanges();

      const emitted: Row[] = [];
      fixture.componentInstance.rowClick.subscribe((r) => emitted.push(r));
      fixture.nativeElement.querySelector('tbody tr').dispatchEvent(new MouseEvent('click'));

      expect(emitted).toEqual([groups[0].primary]);
    });

    it('does not emit rowClick when clickable is false', () => {
      const fixture = create([], columns);
      const groups: TableGroup<Row>[] = [
        { groupId: 'g-1', primary: makeRow({ id: 'r-1' }), extras: [] },
      ];
      fixture.componentRef.setInput('groups', groups);
      fixture.detectChanges();

      const emitted: Row[] = [];
      fixture.componentInstance.rowClick.subscribe((r) => emitted.push(r));
      fixture.nativeElement.querySelector('tbody tr').dispatchEvent(new MouseEvent('click'));

      expect(emitted).toEqual([]);
    });
  });

  // ── DOM rendering: grouped-dynamic variant (groupedDetail) ────────────────────

  describe('grouped-dynamic variant (DOM)', () => {
    const buildDetail = (): GroupedDynamicDetail => ({
      monthHeaders: ['Jan', 'Feb'],
      groups: [
        {
          category: 'cat-1',
          label: 'Category One',
          rows: [
            {
              id: 'row-1',
              badgeLabel: 'B1',
              badgeClasses: 'badge-cls',
              counts: [1, 2],
              piTotal: 3,
            },
          ],
          subtotalCounts: [1, 2],
          subtotalPiTotal: 3,
        },
      ],
      grandTotalCounts: [1, 2],
      grandTotalPiTotal: 3,
    });

    it('renders month headers, group label, row badge, subtotal and grand total', () => {
      const fixture = create();
      fixture.componentRef.setInput('groupedDetail', buildDetail());
      fixture.detectChanges();

      const headerTexts = Array.from(fixture.nativeElement.querySelectorAll('thead th')).map((th) =>
        (th as HTMLElement).textContent?.trim(),
      );
      expect(headerTexts).toEqual(['Position', 'Jan', 'Feb', 'PI TOTAL']);
      expect(fixture.nativeElement.textContent).toContain('Category One');
      expect(fixture.nativeElement.textContent).toContain('B1');
      expect(fixture.nativeElement.textContent).toContain('Category One Subtotal');
      expect(fixture.nativeElement.textContent).toContain('Grand Total');
    });

    it('renders the groupedTotalHeader input in place of the default "PI TOTAL"', () => {
      const fixture = create();
      fixture.componentRef.setInput('groupedDetail', buildDetail());
      fixture.componentRef.setInput('groupedTotalHeader', 'BP TOTAL');
      fixture.detectChanges();

      const headerTexts = Array.from(fixture.nativeElement.querySelectorAll('thead th')).map((th) =>
        (th as HTMLElement).textContent?.trim(),
      );
      expect(headerTexts).toEqual(['Position', 'Jan', 'Feb', 'BP TOTAL']);
    });

    it('drops the total column, subtotal and grand total cells when groupedShowTotal is false', () => {
      const fixture = create();
      fixture.componentRef.setInput('groupedDetail', buildDetail());
      fixture.componentRef.setInput('groupedShowTotal', false);
      fixture.detectChanges();

      const headerTexts = Array.from(fixture.nativeElement.querySelectorAll('thead th')).map((th) =>
        (th as HTMLElement).textContent?.trim(),
      );
      expect(headerTexts).toEqual(['Position', 'Jan', 'Feb']);
      const rows = Array.from(fixture.nativeElement.querySelectorAll('tbody tr')) as HTMLElement[];
      const cellCounts = rows.map((row) => row.querySelectorAll('td').length);
      // group label row, data row, subtotal row, grand total row
      expect(cellCounts).toEqual([1, 3, 3, 3]);
      expect(fixture.nativeElement.querySelector('td[colspan]').getAttribute('colspan')).toBe('3');
    });

    it('formats numeric values using the groupedFormatValue input', () => {
      const fixture = create();
      fixture.componentRef.setInput('groupedDetail', buildDetail());
      fixture.componentRef.setInput('groupedFormatValue', (v: number) => `$${v}`);
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('$1');
      expect(fixture.nativeElement.textContent).toContain('$3');
    });

    it('renders the emptyMessage when groupedDetail.groups is empty', () => {
      const fixture = create();
      fixture.componentRef.setInput('groupedDetail', {
        monthHeaders: [],
        groups: [],
        grandTotalCounts: [],
        grandTotalPiTotal: 0,
      } satisfies GroupedDynamicDetail);
      fixture.componentRef.setInput('emptyMessage', 'Nothing to show');
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('Nothing to show');
    });

    it('renders the title bar only above the first group when groupedDetail is set', () => {
      const fixture = create();
      fixture.componentRef.setInput('title', 'PI Table');
      fixture.componentRef.setInput('groupedDetail', buildDetail());
      fixture.detectChanges();
      const headings = fixture.nativeElement.querySelectorAll('h2');
      expect(headings.length).toBe(1);
      expect(headings[0].textContent).toBe('PI Table');
    });
  });

  // ── outerClass computed ────────────────────────────────────────────────────────

  describe('outerClass()', () => {
    it('uses the grouped-detail layout class when groupedDetail is set', () => {
      const fixture = create();
      fixture.componentRef.setInput('groupedDetail', {
        monthHeaders: [],
        groups: [],
        grandTotalCounts: [],
        grandTotalPiTotal: 0,
      } satisfies GroupedDynamicDetail);
      fixture.detectChanges();
      expect(fixture.componentInstance['outerClass']()).toBe('flex flex-col gap-4');
    });

    it('uses the compact max-height class when compact is true', () => {
      const fixture = create();
      fixture.componentRef.setInput('compact', true);
      fixture.detectChanges();
      expect(fixture.componentInstance['outerClass']()).toContain('max-h-80');
    });

    it('uses the default overflow-hidden class otherwise', () => {
      const fixture = create();
      fixture.detectChanges();
      expect(fixture.componentInstance['outerClass']()).toContain('overflow-hidden');
    });
  });

  // ── sticky header ──────────────────────────────────────────────────────────────

  describe('stickyHeaderMaxHeight', () => {
    const columns: TableColumn<Row>[] = [{ header: 'Name', cell: (r) => r.name }];
    const root = (fixture: ReturnType<typeof create>) => fixture.nativeElement as HTMLElement;

    it('scrolls sideways only, with a plain header, when no max height is set', () => {
      const fixture = create([makeRow()], columns);

      expect(root(fixture).querySelector('thead')?.classList.contains('sticky')).toBe(false);
      expect(root(fixture).querySelector('table')?.parentElement?.className).toBe(
        'overflow-x-auto',
      );
    });

    it('scrolls the rows inside the given height', () => {
      const fixture = create([makeRow()], columns);
      fixture.componentRef.setInput('stickyHeaderMaxHeight', 'max-h-96');
      fixture.detectChanges();

      const scroller = root(fixture).querySelector('table')?.parentElement;
      expect(scroller?.classList.contains('overflow-auto')).toBe(true);
      expect(scroller?.classList.contains('max-h-96')).toBe(true);
    });

    it('keeps the header in view while the rows scroll', () => {
      const fixture = create([makeRow()], columns);
      fixture.componentRef.setInput('stickyHeaderMaxHeight', 'max-h-96');
      fixture.detectChanges();

      const head = root(fixture).querySelector('thead');
      expect(head?.classList.contains('sticky')).toBe(true);
      expect(head?.classList.contains('top-0')).toBe(true);
      expect(head?.classList.contains('z-10')).toBe(true);
    });
  });

  describe('minTableWidth', () => {
    const columns: TableColumn<Row>[] = [{ header: 'Name', cell: (r) => r.name }];
    const tableOf = (fixture: ReturnType<typeof create>) =>
      (fixture.nativeElement as HTMLElement).querySelector('table');

    it('fits the width of its box when no minimum is set', () => {
      const table = tableOf(create([makeRow()], columns));

      expect(Array.from(table?.classList ?? []).sort()).toEqual([
        'border-collapse',
        'table-fixed',
        'w-full',
      ]);
    });

    it('keeps the given minimum width, so a narrow screen scrolls sideways', () => {
      const fixture = create([makeRow()], columns);
      fixture.componentRef.setInput('minTableWidth', 'min-w-[56rem]');
      fixture.detectChanges();

      expect(tableOf(fixture)?.classList.contains('min-w-[56rem]')).toBe(true);
      expect(tableOf(fixture)?.classList.contains('w-full')).toBe(true);
    });
  });
});
