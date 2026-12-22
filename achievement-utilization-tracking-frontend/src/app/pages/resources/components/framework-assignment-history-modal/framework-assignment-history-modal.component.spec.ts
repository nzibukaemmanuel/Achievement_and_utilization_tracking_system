import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { FrameworkAssignmentHistoryModalComponent } from './framework-assignment-history-modal.component';
import type {
  ProjectAssignmentScores,
  ProjectFrameworkHistoryRow,
} from '@core/types/project.types';
import type { AssignmentScoresStatus } from '@core/types/store.types';

const makeRow = (
  overrides: Partial<ProjectFrameworkHistoryRow> = {},
): ProjectFrameworkHistoryRow => ({
  id: 'e1',
  code: 'PI-28.4',
  status: 'UPCOMING',
  framework: '2025-2026 Standard',
  assignmentDate: 'Oct 12, 2026',
  endDate: null,
  isCurrent: true,
  assignedBy: 'Alice Admin',
  piId: 'pi-1',
  frameworkId: 'fw-1',
  replaced: false,
  ...overrides,
});

const SCORES: ProjectAssignmentScores = {
  metrics: [
    { id: 'm1', name: 'Quality', weight: 0.6, achievedScore: 4.256 },
    { id: 'm2', name: 'Delivery', weight: 0.4, achievedScore: null },
  ],
  targetAchievement: 3.5,
  targetComputedAt: null,
};

describe('FrameworkAssignmentHistoryModalComponent', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));

  const create = (
    row: ProjectFrameworkHistoryRow,
    status: AssignmentScoresStatus,
    scores: ProjectAssignmentScores | null = null,
  ) => {
    const fixture = TestBed.createComponent(FrameworkAssignmentHistoryModalComponent);
    fixture.componentRef.setInput('assignment', row);
    fixture.componentRef.setInput('status', status);
    fixture.componentRef.setInput('scores', scores);
    fixture.detectChanges();
    return fixture;
  };
  const textOf = (fixture: { nativeElement: unknown }) =>
    (fixture.nativeElement as HTMLElement).textContent ?? '';

  it('titles the card with the PI code and the framework', () => {
    expect(textOf(create(makeRow(), 'loaded', SCORES))).toContain('PI-28.4 · 2025-2026 Standard');
  });

  it('shows the assignment details', () => {
    const text = textOf(create(makeRow(), 'loaded', SCORES));
    expect(text).toContain('Assignment Date: Oct 12, 2026');
    expect(text).toContain('End Date: Current');
    expect(text).toContain('Assigned By: Alice Admin');
    expect(text).toContain('PI Status: Upcoming');
  });

  it('shows the end date of an ended assignment', () => {
    const row = makeRow({ isCurrent: false, endDate: 'Nov 1, 2026' });
    expect(textOf(create(row, 'loaded', SCORES))).toContain('End Date: Nov 1, 2026');
  });

  it('lists each metric with its score only', () => {
    const text = textOf(create(makeRow(), 'loaded', SCORES));
    expect(text).toContain('Quality: 4.26');
    expect(text).not.toContain('weight');
    expect(text).toContain('Target Achievement: 3.5');
  });

  it('says a metric is not scored yet', () => {
    expect(textOf(create(makeRow(), 'loaded', SCORES))).toContain('Delivery: Not scored yet');
  });

  it('says the Target Achievement is not computed, without an error', () => {
    const fixture = create(makeRow(), 'loaded', { ...SCORES, targetAchievement: null });
    expect(textOf(fixture)).toContain('Target Achievement: Not computed');
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')).toBeNull();
  });

  it('shows when the Target Achievement was computed', () => {
    const fixture = create(makeRow(), 'loaded', {
      ...SCORES,
      targetComputedAt: '2026-12-01T10:00:00',
    });
    expect(textOf(fixture)).toContain('Computed on Dec 1, 2026');
  });

  it('omits the computed date until the Target Achievement is computed', () => {
    expect(textOf(create(makeRow(), 'loaded', SCORES))).not.toContain('Computed on');
  });

  it('says a replaced assignment was replaced before any scores were submitted', () => {
    const unscored: ProjectAssignmentScores = {
      metrics: [{ id: 'm1', name: 'Quality', weight: 1, achievedScore: null }],
      targetAchievement: null,
      targetComputedAt: null,
    };
    const fixture = create(makeRow({ replaced: true, isCurrent: false }), 'loaded', unscored);
    expect(textOf(fixture)).toContain(
      'This framework was replaced before any scores were submitted.',
    );
    expect(textOf(fixture)).not.toContain('Target Achievement');
  });

  it('shows the scores a replaced assignment had when it was replaced', () => {
    const fixture = create(makeRow({ replaced: true, isCurrent: false }), 'loaded', SCORES);
    expect(textOf(fixture)).toContain('Scores as they were when this framework was replaced.');
    expect(textOf(fixture)).toContain('Quality: 4.26');
    expect(textOf(fixture)).toContain('Target Achievement: 3.5');
    expect(textOf(fixture)).not.toContain('replaced before any scores were submitted');
  });

  it('shows a spinner, not the empty message, while a replaced assignment loads', () => {
    const fixture = create(makeRow({ replaced: true, isCurrent: false }), 'loading');
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('auts-spinner')).toBeTruthy();
    expect(root.textContent).not.toContain('replaced before any scores were submitted');
  });

  describe('current framework badge', () => {
    const badgeOf = (fixture: { nativeElement: unknown }) =>
      (fixture.nativeElement as HTMLElement).querySelector(
        '[data-testid="current-framework-badge"]',
      );

    it('marks the framework currently assigned to the project', () => {
      expect(badgeOf(create(makeRow(), 'loaded', SCORES))?.textContent?.trim()).toBe('Current');
    });

    it('does not mark a framework that no longer applies', () => {
      const row = makeRow({ isCurrent: false, endDate: 'Nov 1, 2026' });

      expect(badgeOf(create(row, 'loaded', SCORES))).toBeNull();
    });

    it('keeps the badge off the replaced frameworks listed in the card', () => {
      const replacements = [
        {
          id: 's1',
          piPeriodId: 'pi-1',
          frameworkId: 'fw-old',
          frameworkName: 'Old Framework',
          replacedAt: '2026-11-02T12:00:00',
          scores: SCORES,
        },
      ];
      const fixture = create(makeRow({ replacements }), 'loaded', SCORES);

      expect(
        (fixture.nativeElement as HTMLElement).querySelectorAll(
          '[data-testid="current-framework-badge"]',
        ),
      ).toHaveLength(1);
    });
  });

  describe('replaced frameworks', () => {
    const replacement = {
      id: 's1',
      piPeriodId: 'pi-1',
      frameworkId: 'fw-old',
      frameworkName: 'Old Framework',
      replacedAt: '2026-11-02T12:00:00',
      scores: {
        metrics: [{ id: 'm1', name: 'Quality', weight: 1, achievedScore: 88.456 }],
        targetAchievement: 91.2,
        targetComputedAt: '2026-11-01T10:00:00',
      },
    };
    const blocksOf = (fixture: { nativeElement: unknown }) =>
      (fixture.nativeElement as HTMLElement).querySelectorAll('[data-testid="replaced-framework"]');

    it('lists what the project had under each replaced framework', () => {
      const text = textOf(create(makeRow({ replacements: [replacement] }), 'loaded', SCORES));

      expect(text).toContain('Replaced frameworks');
      expect(text).toContain('Old Framework');
      expect(text).toContain('Replaced on Nov 2, 2026');
      expect(text).toContain('Quality: 88.46');
      expect(text).toContain('Target Achievement: 91.2');
      expect(text).toContain('Computed on Nov 1, 2026');
    });

    it('says a replaced framework never had a Target Achievement computed', () => {
      const unscored = {
        ...replacement,
        scores: { ...replacement.scores, targetAchievement: null, targetComputedAt: null },
      };
      const [block] = blocksOf(create(makeRow({ replacements: [unscored] }), 'loaded', SCORES));

      expect(block.textContent).toContain('Target Achievement: Not computed');
      expect(block.textContent).not.toContain('Computed on');
    });

    it('lists every replacement in the order given', () => {
      const older = { ...replacement, id: 's0', frameworkName: 'Older Framework' };
      const blocks = blocksOf(
        create(makeRow({ replacements: [replacement, older] }), 'loaded', SCORES),
      );

      expect(Array.from(blocks).map((b) => b.querySelector('p')?.textContent)).toEqual([
        'Old Framework',
        'Older Framework',
      ]);
    });

    it('keeps the current scores above the replaced frameworks', () => {
      const text = textOf(create(makeRow({ replacements: [replacement] }), 'loaded', SCORES));

      expect(text.indexOf('Target Achievement: 3.5')).toBeLessThan(text.indexOf('Old Framework'));
    });

    it('shows no replaced section when nothing was replaced', () => {
      expect(textOf(create(makeRow(), 'loaded', SCORES))).not.toContain('Replaced frameworks');
    });
  });

  it('says there are no scores, without an error, when the assignment is not found', () => {
    const fixture = create(makeRow(), 'not-found');
    const root = fixture.nativeElement as HTMLElement;
    expect(textOf(fixture)).toContain('not assigned to the project in this PI');
    expect(root.querySelector('[role="alert"]')).toBeNull();
    expect(textOf(fixture)).not.toContain('Target Achievement');
  });

  it('shows a spinner while the scores load', () => {
    const fixture = create(makeRow(), 'loading');
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('auts-spinner')).toBeTruthy();
    expect(root.textContent).not.toContain('Target Achievement');
  });

  it('shows an error message when the scores cannot be loaded', () => {
    const fixture = create(makeRow(), 'error');
    const alert = (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('could not be loaded');
  });

  it('emits closed on Escape', () => {
    const fixture = create(makeRow(), 'loaded', SCORES);
    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

    expect(closed).toHaveBeenCalled();
  });

  it('emits closed from the close button', () => {
    const fixture = create(makeRow(), 'loaded', SCORES);
    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);

    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLElement>('auts-button button')
      ?.click();

    expect(closed).toHaveBeenCalledTimes(1);
  });

  it('emits closed when the backdrop is clicked, not the card', () => {
    const fixture = create(makeRow(), 'loaded', SCORES);
    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);
    const root = fixture.nativeElement as HTMLElement;

    root.querySelector<HTMLElement>('[data-modal-content]')?.click();
    expect(closed).not.toHaveBeenCalled();

    root.querySelector<HTMLElement>('.fixed')?.click();
    expect(closed).toHaveBeenCalledTimes(1);
  });

  describe('search', () => {
    const replaced = {
      id: 's1',
      piPeriodId: 'pi-1',
      frameworkId: 'fw-old',
      frameworkName: 'Old Framework',
      replacedAt: '2026-11-02T12:00:00',
      scores: {
        metrics: [
          { id: 'm1', name: 'Quality', weight: 0.5, achievedScore: 88.456 },
          { id: 'm3', name: 'Reliability', weight: 0.5, achievedScore: 70 },
        ],
        targetAchievement: 79,
        targetComputedAt: null,
      },
    };
    const searchFor = (term: string) => {
      const fixture = create(makeRow({ replacements: [replaced] }), 'loaded', SCORES);
      fixture.componentInstance['searchTerm'].set(term);
      fixture.detectChanges();
      return textOf(fixture);
    };

    it('finds the current framework by its name', () => {
      const text = searchFor('standard');

      expect(text).toContain('Quality: 4.26');
      expect(text).toContain('Delivery: Not scored yet');
      expect(text).not.toContain('Old Framework');
    });

    it('finds a replaced framework by its name', () => {
      const text = searchFor('old framework');

      expect(text).toContain('Old Framework');
      expect(text).toContain('Reliability: 70');
      expect(text).not.toContain('Quality: 4.26');
    });

    it('finds both the current and the replaced frameworks by the PI name', () => {
      const text = searchFor('pi-28');

      expect(text).toContain('Quality: 4.26');
      expect(text).toContain('Old Framework');
      expect(text).toContain('Reliability: 70');
    });

    it('finds a framework by a metric score', () => {
      const text = searchFor('88.4');

      expect(text).toContain('Old Framework');
      expect(text).toContain('Quality: 88.46');
      expect(text).not.toContain('Reliability');
    });

    it('says nothing matches when no framework does', () => {
      expect(searchFor('zzz')).toContain('No frameworks match your search or filters.');
    });
  });

  describe('metric filter', () => {
    const replaced = {
      id: 's1',
      piPeriodId: 'pi-1',
      frameworkId: 'fw-old',
      frameworkName: 'Old Framework',
      replacedAt: '2026-11-02T12:00:00',
      scores: {
        metrics: [
          { id: 'm1', name: 'Quality', weight: 0.5, achievedScore: 88.456 },
          { id: 'm3', name: 'Reliability', weight: 0.5, achievedScore: 70 },
        ],
        targetAchievement: 79,
        targetComputedAt: null,
      },
    };
    const filterBy = (...metrics: string[]) => {
      const fixture = create(makeRow({ replacements: [replaced] }), 'loaded', SCORES);
      fixture.componentInstance['selectedMetrics'].set(new Set(metrics));
      fixture.detectChanges();
      return { fixture, text: textOf(fixture) };
    };

    it('lists the metrics of the current and the replaced frameworks as options', () => {
      const { fixture } = filterBy();

      expect(fixture.componentInstance['metricOptions']().map((o) => o.name)).toEqual([
        'Delivery',
        'Quality',
        'Reliability',
      ]);
    });

    it('labels the trigger with how many metrics are selected', () => {
      expect(filterBy().fixture.componentInstance['metricTriggerLabel']()).toBe('All metrics');
      expect(filterBy('Quality').fixture.componentInstance['metricTriggerLabel']()).toBe(
        '1 metric',
      );
      expect(
        filterBy('Quality', 'Reliability').fixture.componentInstance['metricTriggerLabel'](),
      ).toBe('2 metrics');
    });

    it('keeps only the selected metric in every framework', () => {
      const { text } = filterBy('Quality');

      expect(text).toContain('Quality: 4.26');
      expect(text).toContain('Quality: 88.46');
      expect(text).not.toContain('Delivery');
      expect(text).not.toContain('Reliability');
    });

    it('keeps every selected metric when several are chosen', () => {
      const { text } = filterBy('Delivery', 'Reliability');

      expect(text).toContain('Delivery: Not scored yet');
      expect(text).toContain('Reliability: 70');
      expect(text).not.toContain('Quality');
    });

    it('hides a replaced framework that has none of the selected metrics', () => {
      const { text } = filterBy('Delivery');

      expect(text).not.toContain('Old Framework');
      expect(text).toContain('No replaced frameworks match.');
    });

    it('works together with the search', () => {
      const { fixture } = filterBy('Quality', 'Reliability');
      fixture.componentInstance['searchTerm'].set('old framework');
      fixture.detectChanges();

      expect(textOf(fixture)).toContain('Old Framework');
      expect(textOf(fixture)).toContain('Reliability: 70');
      expect(textOf(fixture)).not.toContain('Quality: 4.26');
    });
  });

  describe('score range', () => {
    const replaced = {
      id: 's1',
      piPeriodId: 'pi-1',
      frameworkId: 'fw-old',
      frameworkName: 'Old Framework',
      replacedAt: '2026-11-02T12:00:00',
      scores: {
        metrics: [
          { id: 'm1', name: 'Quality', weight: 0.5, achievedScore: 88.456 },
          { id: 'm3', name: 'Reliability', weight: 0.5, achievedScore: 70 },
        ],
        targetAchievement: 79,
        targetComputedAt: null,
      },
    };
    const open = () => create(makeRow({ replacements: [replaced] }), 'loaded', SCORES);
    const type = (fixture: ReturnType<typeof open>, label: string, value: string) => {
      const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
        'input[aria-label="' + label + '"]',
      );
      if (!input) throw new Error('No ' + label + ' field');
      input.value = value;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };

    it('keeps metrics scored at or above the minimum', () => {
      const fixture = open();
      type(fixture, 'Minimum score', '80');

      expect(textOf(fixture)).toContain('Quality: 88.46');
      expect(textOf(fixture)).not.toContain('Reliability');
      expect(textOf(fixture)).not.toContain('Quality: 4.26');
    });

    it('keeps metrics scored at or below the maximum', () => {
      const fixture = open();
      type(fixture, 'Maximum score', '70');

      expect(textOf(fixture)).toContain('Reliability: 70');
      expect(textOf(fixture)).not.toContain('Quality: 88.46');
    });

    it('keeps metrics between the minimum and the maximum', () => {
      const fixture = open();
      type(fixture, 'Minimum score', '4');
      type(fixture, 'Maximum score', '75');

      expect(textOf(fixture)).toContain('Quality: 4.26');
      expect(textOf(fixture)).toContain('Reliability: 70');
      expect(textOf(fixture)).not.toContain('Quality: 88.46');
    });

    it('leaves out metrics that have not been scored', () => {
      const fixture = open();
      type(fixture, 'Minimum score', '0');

      expect(textOf(fixture)).not.toContain('Delivery');
    });

    it('applies the range to the selected metrics only', () => {
      const fixture = open();
      fixture.componentInstance['selectedMetrics'].set(new Set(['Quality']));
      type(fixture, 'Minimum score', '50');

      expect(textOf(fixture)).toContain('Quality: 88.46');
      expect(textOf(fixture)).not.toContain('Reliability');
    });

    it('treats an emptied field as no bound', () => {
      const fixture = open();
      type(fixture, 'Minimum score', '95');
      type(fixture, 'Minimum score', '');

      expect(textOf(fixture)).toContain('Delivery: Not scored yet');
      expect(textOf(fixture)).toContain('Reliability: 70');
    });

    it('warns when the minimum is above the maximum', () => {
      const fixture = open();
      type(fixture, 'Minimum score', '90');
      type(fixture, 'Maximum score', '10');

      const alert = (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]');
      expect(alert?.textContent).toContain('minimum score must not be higher');
    });

    it('does not warn for a valid range', () => {
      const fixture = open();
      type(fixture, 'Minimum score', '10');
      type(fixture, 'Maximum score', '90');

      expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')).toBeNull();
    });
  });

  describe('clearing filters', () => {
    const replaced = {
      id: 's1',
      piPeriodId: 'pi-1',
      frameworkId: 'fw-old',
      frameworkName: 'Old Framework',
      replacedAt: '2026-11-02T12:00:00',
      scores: {
        metrics: [
          { id: 'm1', name: 'Quality', weight: 0.5, achievedScore: 88.456 },
          { id: 'm3', name: 'Reliability', weight: 0.5, achievedScore: 70 },
        ],
        targetAchievement: 79,
        targetComputedAt: null,
      },
    };
    const open = () => create(makeRow({ replacements: [replaced] }), 'loaded', SCORES);
    const root = (fixture: ReturnType<typeof open>) => fixture.nativeElement as HTMLElement;
    const chips = (fixture: ReturnType<typeof open>) =>
      Array.from(root(fixture).querySelectorAll('[data-testid="active-filters"] > span')).map(
        (chip) => chip.textContent?.trim(),
      );
    const clickButton = (fixture: ReturnType<typeof open>, label: string) => {
      const button = root(fixture).querySelector<HTMLElement>('button[aria-label="' + label + '"]');
      if (!button) throw new Error('No button ' + label);
      button.click();
      fixture.detectChanges();
    };
    const filtered = () => {
      const fixture = open();
      const card = fixture.componentInstance;
      card['searchTerm'].set('quality');
      card['selectedMetrics'].set(new Set(['Quality', 'Reliability']));
      card['minScore'].set(60);
      card['maxScore'].set(95);
      fixture.detectChanges();
      return fixture;
    };

    it('shows no filter chips until a filter is used', () => {
      expect(root(open()).querySelector('[data-testid="active-filters"]')).toBeNull();
    });

    it('shows a chip for each filter in use', () => {
      expect(chips(filtered())).toEqual([
        'Search: quality',
        'Quality',
        'Reliability',
        'Min score: 60',
        'Max score: 95',
      ]);
    });

    it('clears the search on its own', () => {
      const fixture = filtered();
      clickButton(fixture, 'Clear Search: quality');

      expect(fixture.componentInstance['searchTerm']()).toBe('');
      expect(fixture.componentInstance['selectedMetrics']().size).toBe(2);
      expect(fixture.componentInstance['minScore']()).toBe(60);
    });

    it('clears one metric on its own', () => {
      const fixture = filtered();
      clickButton(fixture, 'Clear Quality');

      expect([...fixture.componentInstance['selectedMetrics']()]).toEqual(['Reliability']);
      expect(fixture.componentInstance['searchTerm']()).toBe('quality');
    });

    it('clears the minimum and the maximum separately', () => {
      const fixture = filtered();
      clickButton(fixture, 'Clear Min score: 60');
      expect(fixture.componentInstance['minScore']()).toBeNull();
      expect(fixture.componentInstance['maxScore']()).toBe(95);

      clickButton(fixture, 'Clear Max score: 95');
      expect(fixture.componentInstance['maxScore']()).toBeNull();
    });

    it('empties the score fields when their filters are cleared', () => {
      const fixture = filtered();
      clickButton(fixture, 'Clear Min score: 60');

      const min = root(fixture).querySelector<HTMLInputElement>(
        'input[aria-label="Minimum score"]',
      );
      expect(min?.value).toBe('');
    });

    it('resets every filter at once', () => {
      const fixture = filtered();
      const reset = Array.from(root(fixture).querySelectorAll<HTMLElement>('button')).find(
        (button) => button.textContent?.trim() === 'Reset all',
      );
      reset?.click();
      fixture.detectChanges();

      const card = fixture.componentInstance;
      expect(card['searchTerm']()).toBe('');
      expect(card['selectedMetrics']().size).toBe(0);
      expect(card['minScore']()).toBeNull();
      expect(card['maxScore']()).toBeNull();
      expect(root(fixture).querySelector('[data-testid="active-filters"]')).toBeNull();
      expect(textOf(fixture)).toContain('Old Framework');
    });
  });

  describe('when nothing matches', () => {
    const replaced = {
      id: 's1',
      piPeriodId: 'pi-1',
      frameworkId: 'fw-old',
      frameworkName: 'Old Framework',
      replacedAt: '2026-11-02T12:00:00',
      scores: {
        metrics: [{ id: 'm3', name: 'Reliability', weight: 1, achievedScore: 70 }],
        targetAchievement: 70,
        targetComputedAt: null,
      },
    };
    const searchFor = (term: string, replacements = [replaced]) => {
      const fixture = create(makeRow({ replacements }), 'loaded', SCORES);
      fixture.componentInstance['searchTerm'].set(term);
      fixture.detectChanges();
      return fixture;
    };
    const noMatches = (fixture: ReturnType<typeof searchFor>) =>
      (fixture.nativeElement as HTMLElement).querySelector('[data-testid="no-matches"]');

    it('shows one message when no framework matches', () => {
      const fixture = searchFor('zzz');

      expect(noMatches(fixture)?.textContent).toContain(
        'No frameworks match your search or filters.',
      );
      expect(textOf(fixture)).not.toContain('Target Achievement');
      expect(textOf(fixture)).not.toContain('Replaced frameworks');
    });

    it('shows the message when the card has no replaced frameworks', () => {
      expect(noMatches(searchFor('zzz', []))).not.toBeNull();
    });

    it('lets the user reset the filters from the message', () => {
      const fixture = searchFor('zzz');
      noMatches(fixture)?.querySelector<HTMLElement>('button')?.click();
      fixture.detectChanges();

      expect(noMatches(fixture)).toBeNull();
      expect(textOf(fixture)).toContain('Quality: 4.26');
    });

    it('says the current framework does not match when only a replaced one does', () => {
      const fixture = searchFor('reliability');

      expect(noMatches(fixture)).toBeNull();
      expect(textOf(fixture)).toContain('The current framework does not match');
      expect(textOf(fixture)).toContain('Old Framework');
    });

    it('shows no message while nothing is filtered', () => {
      const fixture = searchFor('');

      expect(noMatches(fixture)).toBeNull();
      expect(textOf(fixture)).toContain('Quality: 4.26');
    });

    it('shows no message while the scores are still loading', () => {
      const fixture = create(makeRow(), 'loading');
      fixture.componentInstance['searchTerm'].set('zzz');
      fixture.detectChanges();

      expect(noMatches(fixture)).toBeNull();
    });
  });
});
