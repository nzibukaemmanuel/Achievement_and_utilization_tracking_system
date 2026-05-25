import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CreatePiModalComponent } from './create-pi-modal.component';
import type { CreatePiInput } from '../../types/pi.types';

describe('CreatePiModalComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CreatePiModalComponent],
      providers: [provideRouter([])],
    });
  });

  const createFixture = (frameworks: { value: string; label: string }[] = []) => {
    const fixture = TestBed.createComponent(CreatePiModalComponent);
    fixture.componentRef.setInput('scoringFrameworks', frameworks);
    fixture.detectChanges();
    return fixture;
  };

  it('renders the modal with the title "Create new PI"', () => {
    const fixture = createFixture();
    const el: HTMLElement = fixture.nativeElement;
    const heading = el.querySelector('h2') as HTMLElement;
    expect(heading?.textContent?.trim()).toBe('Create new PI');
  });

  it('does not show name error initially (before submission)', () => {
    const fixture = createFixture();
    const component = fixture.componentInstance;
    expect(component['nameError']()).toBeNull();
  });

  it('shows name error after attempting to save with an empty name', () => {
    const fixture = createFixture();
    const component = fixture.componentInstance;

    component['onSave']();
    fixture.detectChanges();

    expect(component['nameError']()).toBe('PI name is required');
  });

  it('does not emit confirmed when name is empty', () => {
    const fixture = createFixture();
    const component = fixture.componentInstance;
    const emitted: CreatePiInput[] = [];
    component.confirmed.subscribe((v) => emitted.push(v));

    component['onSave']();

    expect(emitted).toHaveLength(0);
  });

  it('emits confirmed with correct payload when form is valid', () => {
    const fixture = createFixture([{ value: 'fw-1', label: 'Standard' }]);
    const component = fixture.componentInstance;
    const emitted: CreatePiInput[] = [];
    component.confirmed.subscribe((v) => emitted.push(v));

    const start = new Date('2025-01-01');
    const end = new Date('2025-03-31');

    component['nameValue'].set('PI-25.1');
    component['startDate'].set(start);
    component['endDate'].set(end);
    component['selectedFramework'].set('fw-1');

    component['onSave']();

    expect(emitted).toHaveLength(1);
    expect(emitted[0]).toEqual({
      name: 'PI-25.1',
      startDate: start,
      endDate: end,
      scoringFrameworkId: 'fw-1',
    });
  });

  it('trims whitespace from the PI name before emitting', () => {
    const fixture = createFixture();
    const component = fixture.componentInstance;
    const emitted: CreatePiInput[] = [];
    component.confirmed.subscribe((v) => emitted.push(v));

    component['nameValue'].set('  PI-25.1  ');
    component['onSave']();

    expect(emitted[0]?.name).toBe('PI-25.1');
  });

  it('emits cancelled when cancel action is triggered', () => {
    const fixture = createFixture();
    const component = fixture.componentInstance;
    const emitted: void[] = [];
    component.cancelled.subscribe(() => emitted.push(undefined));

    component['onCancel']();

    expect(emitted).toHaveLength(1);
  });

  it('clears name error after entering a valid name and re-saving', () => {
    const fixture = createFixture();
    const component = fixture.componentInstance;

    // First attempt — empty name triggers error
    component['onSave']();
    fixture.detectChanges();
    expect(component['nameError']()).toBe('PI name is required');

    // Now set a valid name
    component['nameValue'].set('PI-25.1');
    fixture.detectChanges();
    expect(component['nameError']()).toBeNull();
  });

  it('accepts null for both start and end dates', () => {
    const fixture = createFixture();
    const component = fixture.componentInstance;
    const emitted: CreatePiInput[] = [];
    component.confirmed.subscribe((v) => emitted.push(v));

    component['nameValue'].set('PI-25.1');
    component['startDate'].set(null);
    component['endDate'].set(null);
    component['onSave']();

    expect(emitted[0]?.startDate).toBeNull();
    expect(emitted[0]?.endDate).toBeNull();
  });

  it('updates startDate signal via onStartDateChange', () => {
    const fixture = createFixture();
    const component = fixture.componentInstance;
    const date = new Date('2025-04-01');

    component['onStartDateChange'](date);

    expect(component['startDate']()).toBe(date);
  });

  it('updates endDate signal via onEndDateChange', () => {
    const fixture = createFixture();
    const component = fixture.componentInstance;
    const date = new Date('2025-06-30');

    component['onEndDateChange'](date);

    expect(component['endDate']()).toBe(date);
  });

  it('accepts scoring framework options as an input', () => {
    const frameworks = [
      { value: 'fw-1', label: 'Standard' },
      { value: 'fw-2', label: 'Advanced' },
    ];
    const fixture = createFixture(frameworks);
    expect(fixture.componentInstance.scoringFrameworks()).toEqual(frameworks);
  });
});
