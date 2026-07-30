import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SelectStakeholdersModalComponent } from './select-stakeholders-modal.component';

const ITEMS = [
  { id: 'sh-1', name: 'Ama Boateng', email: 'ama.boateng@amalitech.com' },
  { id: 'sh-2', name: 'Kwame Owusu', email: 'kwame.owusu@amalitech.com' },
];

describe('SelectStakeholdersModalComponent', () => {
  const create = (selected: Set<string> = new Set()) => {
    const fixture = TestBed.createComponent(SelectStakeholdersModalComponent);
    fixture.componentRef.setInput('items', ITEMS);
    fixture.componentRef.setInput('selected', selected);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SelectStakeholdersModalComponent],
      providers: [provideRouter([])],
    });
  });

  it('creates', () => {
    const fixture = create();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('seeds the draft from the selected input on init', () => {
    const fixture = create(new Set(['sh-1']));
    expect(fixture.componentInstance['draft']().has('sh-1')).toBe(true);
    expect(fixture.componentInstance['selectedCount']()).toBe(1);
  });

  it('renders each stakeholder name once the dropdown is opened', () => {
    const fixture = create();
    fixture.componentInstance['toggleDropdown']();
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Ama Boateng');
    expect(text).toContain('Kwame Owusu');
  });

  it('keeps the stakeholder list collapsed until the dropdown is toggled open', () => {
    const fixture = create();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).not.toContain('Ama Boateng');
  });

  describe('toggleItem()', () => {
    it('adds an item to the draft', () => {
      const fixture = create();
      fixture.componentInstance['toggleItem']('sh-1');
      expect(fixture.componentInstance['draft']().has('sh-1')).toBe(true);
    });

    it('removes an item already in the draft', () => {
      const fixture = create(new Set(['sh-1']));
      fixture.componentInstance['toggleItem']('sh-1');
      expect(fixture.componentInstance['draft']().has('sh-1')).toBe(false);
    });
  });

  describe('search', () => {
    it('filteredItems returns everything when the query is empty', () => {
      const fixture = create();
      expect(fixture.componentInstance['filteredItems']()).toEqual(ITEMS);
    });

    it('filteredItems filters by name case-insensitively', () => {
      const fixture = create();
      fixture.componentInstance['setSearchQuery']('kwame');
      expect(fixture.componentInstance['filteredItems']()).toEqual([
        { id: 'sh-2', name: 'Kwame Owusu', email: 'kwame.owusu@amalitech.com' },
      ]);
    });

    it('resets the search query when the dropdown is reopened', () => {
      const fixture = create();
      fixture.componentInstance['toggleDropdown'](); // open
      fixture.componentInstance['setSearchQuery']('ama');
      fixture.componentInstance['toggleDropdown'](); // close
      fixture.componentInstance['toggleDropdown'](); // reopen
      expect(fixture.componentInstance['searchQuery']()).toBe('');
    });
  });

  describe('onConfirm()', () => {
    it('emits the current draft via applied', () => {
      const fixture = create(new Set(['sh-1']));
      const emitted: Set<string>[] = [];
      fixture.componentInstance.applied.subscribe((s) => emitted.push(s));

      fixture.componentInstance['toggleItem']('sh-2');
      fixture.componentInstance['onConfirm']();

      expect(emitted).toHaveLength(1);
      expect(emitted[0]).toEqual(new Set(['sh-1', 'sh-2']));
    });
  });

  describe('onCancel()', () => {
    it('emits cancelled', () => {
      const fixture = create();
      let cancelledCount = 0;
      fixture.componentInstance.cancelled.subscribe(() => cancelledCount++);

      fixture.componentInstance['onCancel']();

      expect(cancelledCount).toBe(1);
    });
  });
});
