import { Component } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { TableGroupCellDirective } from './table-group-cell.directive';
import type { TableColumn } from '@core/types/table.types';

interface Row {
  id: string;
  name: string;
}

@Component({
  template: `
    <ng-template #cell [autsTableGroupCell]="items" let-col="col" let-item="item">
      <span class="header">{{ col.header }}</span>
      <span class="name">{{ item.name }}</span>
    </ng-template>
    <ng-container
      [ngTemplateOutlet]="cell"
      [ngTemplateOutletContext]="{ col: columns[0], item: items[0] }"
    />
  `,
  imports: [TableGroupCellDirective, NgTemplateOutlet],
})
class TestHostComponent {
  public readonly items: Row[] = [{ id: 'r-1', name: 'Alice' }];
  public readonly columns: TableColumn<Row>[] = [{ header: 'Name', cell: (r) => r.name }];
}

describe('TableGroupCellDirective', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TestHostComponent] });
  });

  it('renders the templated context (col + item) it types', () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.header')?.textContent).toContain('Name');
    expect(fixture.nativeElement.querySelector('.name')?.textContent).toContain('Alice');
  });

  it('ngTemplateContextGuard always returns true', () => {
    expect(TableGroupCellDirective.ngTemplateContextGuard({} as never, {})).toBe(true);
  });
});
