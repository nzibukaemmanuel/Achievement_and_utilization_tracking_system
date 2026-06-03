import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ProjectsPageComponent } from './projects-page.component';

describe('ProjectsPageComponent', () => {
  const create = () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [ProjectsPageComponent],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(ProjectsPageComponent);
    fixture.detectChanges();
    return fixture;
  };

  it('renders the scoring frameworks table with dummy data', () => {
    const fixture = create();
    expect(fixture.nativeElement.textContent).toContain('Scoring Frameworks');
    expect(fixture.nativeElement.textContent).toContain('Platform Delivery');
    expect(fixture.nativeElement.textContent).toContain('35%');
  });

  it('opens the manage columns panel', () => {
    const fixture = create();
    const button = (
      fixture.nativeElement.querySelector('auts-button[title="Manage Columns"]') as HTMLElement
    )?.querySelector('button') as HTMLButtonElement;
    button.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Select All');
  });

  it('toggleManageColumns toggles the panel open/closed', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    expect(comp['isManageColumnsOpen']()).toBe(false);
    comp['toggleManageColumns']();
    expect(comp['isManageColumnsOpen']()).toBe(true);
    comp['toggleManageColumns']();
    expect(comp['isManageColumnsOpen']()).toBe(false);
  });

  it('onColumnSearch filters draftColumns by name', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const event = { target: { value: 'quality' } } as unknown as Event;
    comp['onColumnSearch'](event);
    const names = comp['filteredDraftColumns']().map((c) => c.name.toLowerCase());
    expect(names.every((n) => n.includes('quality'))).toBe(true);
  });

  it('filteredDraftColumns returns all when search is empty', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    expect(comp['filteredDraftColumns']().length).toBe(comp['draftColumns']().length);
  });

  it('toggleSelectAll selects all columns when none are selected', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['clearDraftSelection']();
    comp['toggleSelectAll']();
    expect(comp['draftColumns']().every((c) => c.visible)).toBe(true);
  });

  it('toggleSelectAll deselects all when all are selected', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    // ensure all are selected first
    comp['draftColumns'].update((cols) => cols.map((c) => ({ ...c, visible: true })));
    comp['toggleSelectAll']();
    expect(comp['draftColumns']().every((c) => !c.visible)).toBe(true);
  });

  it('toggleDraftColumn flips visibility for the given column', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    const firstId = comp['draftColumns']()[0].id;
    const initial = comp['draftColumns']()[0].visible;
    comp['toggleDraftColumn'](firstId);
    expect(comp['draftColumns']()[0].visible).toBe(!initial);
  });

  it('clearDraftSelection hides all columns', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['clearDraftSelection']();
    expect(comp['draftColumns']().every((c) => !c.visible)).toBe(true);
  });

  it('applyColumnChanges closes the manage columns panel', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['isManageColumnsOpen'].set(true);
    comp['applyColumnChanges']();
    expect(comp['isManageColumnsOpen']()).toBe(false);
  });

  it('weightDisplay returns the value when provided', () => {
    const fixture = create();
    expect(fixture.componentInstance['weightDisplay']('35%')).toBe('35%');
  });

  it('weightDisplay returns em-dash when value is undefined', () => {
    const fixture = create();
    expect(fixture.componentInstance['weightDisplay'](undefined)).toBe('—');
  });

  it('visibleColumns returns only visible columns', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['clearDraftSelection']();
    comp['toggleDraftColumn'](comp['draftColumns']()[0].id);
    expect(comp['visibleColumns']().length).toBe(1);
  });

  it('selectedDraftCount reflects number of visible columns', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['clearDraftSelection']();
    expect(comp['selectedDraftCount']()).toBe(0);
    comp['toggleDraftColumn'](comp['draftColumns']()[0].id);
    expect(comp['selectedDraftCount']()).toBe(1);
  });

  it('allDraftSelected is true when all columns are visible', () => {
    const fixture = create();
    const comp = fixture.componentInstance;
    comp['draftColumns'].update((cols) => cols.map((c) => ({ ...c, visible: true })));
    expect(comp['allDraftSelected']()).toBe(true);
  });

  it('hasFrameworks is true when frameworks are loaded', () => {
    const fixture = create();
    expect(fixture.componentInstance['hasFrameworks']()).toBe(true);
  });
});
