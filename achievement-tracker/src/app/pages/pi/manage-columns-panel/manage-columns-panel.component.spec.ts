import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ManageColumnsPanelComponent } from './manage-columns-panel.component';

describe('ManageColumnsPanelComponent', () => {
  let fixture: ComponentFixture<ManageColumnsPanelComponent>;
  let component: ManageColumnsPanelComponent;

  const COLUMNS = ['Quality', 'Delivery', 'Target Achievement'];

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ManageColumnsPanelComponent],
      providers: [provideRouter([])],
    });
    fixture = TestBed.createComponent(ManageColumnsPanelComponent);
    fixture.componentRef.setInput('columns', COLUMNS);
    fixture.componentRef.setInput('selected', []);
  });

  const init = () => {
    fixture.detectChanges();
    component = fixture.componentInstance;
  };

  it('should create', () => {
    init();
    expect(component).toBeTruthy();
  });

  describe('ngOnInit()', () => {
    it('initialises draft from selected when selection is non-empty', () => {
      fixture.componentRef.setInput('selected', ['Quality']);
      init();
      expect(component['draft']()).toEqual(['Quality']);
    });

    it('initialises draft from all columns when selected is empty', () => {
      init();
      expect(component['draft']()).toEqual(COLUMNS);
    });
  });

  describe('isAllSelected()', () => {
    it('returns true when draft matches all columns', () => {
      init();
      expect(component['isAllSelected']()).toBe(true);
    });

    it('returns false when draft has fewer columns', () => {
      fixture.componentRef.setInput('selected', ['Quality']);
      init();
      expect(component['isAllSelected']()).toBe(false);
    });
  });

  describe('isChecked()', () => {
    it('returns true for a column in the draft', () => {
      init();
      expect(component['isChecked']('Quality')).toBe(true);
    });

    it('returns false for a column not in the draft', () => {
      fixture.componentRef.setInput('selected', ['Delivery']);
      init();
      expect(component['isChecked']('Quality')).toBe(false);
    });
  });

  describe('toggleAll()', () => {
    it('clears draft when all are selected', () => {
      init();
      component['toggleAll']();
      expect(component['draft']()).toEqual([]);
    });

    it('selects all columns when draft is empty', () => {
      fixture.componentRef.setInput('selected', ['Quality']);
      init();
      component['draft'].set([]);
      component['toggleAll']();
      expect(component['draft']()).toEqual(COLUMNS);
    });
  });

  describe('toggle()', () => {
    it('adds a column not currently in draft', () => {
      fixture.componentRef.setInput('selected', ['Quality']);
      init();
      component['toggle']('Delivery');
      expect(component['draft']()).toContain('Delivery');
    });

    it('removes a column that is in the draft', () => {
      init();
      component['toggle']('Quality');
      expect(component['draft']()).not.toContain('Quality');
    });
  });

  describe('clearAll()', () => {
    it('empties the draft', () => {
      init();
      component['clearAll']();
      expect(component['draft']()).toEqual([]);
    });
  });

  describe('apply()', () => {
    it('emits applied with the current draft', () => {
      fixture.componentRef.setInput('selected', ['Delivery']);
      init();
      const emitted: string[][] = [];
      component.applied.subscribe((v) => emitted.push(v));
      component['apply']();
      expect(emitted).toEqual([['Delivery']]);
    });
  });

  describe('closed output', () => {
    it('closed output is accessible', () => {
      init();
      expect(component.closed).toBeTruthy();
    });
  });
});
