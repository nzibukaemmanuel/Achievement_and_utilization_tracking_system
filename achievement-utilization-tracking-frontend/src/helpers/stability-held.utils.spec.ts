import { formatHeldStability, heldStabilityNote } from './stability-held.utils';

describe('formatHeldStability', () => {
  it('shows the saved value, an arrow and the held value', () => {
    expect(formatHeldStability({ current: 99, held: 97.5, heldAt: null })).toBe(
      '99% → 97.5% (flagged for review)',
    );
  });

  it('shows a dash when there is no saved value', () => {
    expect(formatHeldStability({ current: null, held: 96, heldAt: null })).toBe(
      '- → 96% (flagged for review)',
    );
  });
});

describe('heldStabilityNote', () => {
  it('is empty when nothing is flagged', () => {
    expect(heldStabilityNote(0)).toBe('');
  });

  it('speaks of one project in the singular', () => {
    const text = heldStabilityNote(1);
    expect(text).toContain('The Operational Stability value of 1 project changed');
    expect(text).toContain('The saved value is kept');
    expect(text).toContain('Nothing was applied.');
  });

  it('speaks of several projects in the plural', () => {
    const text = heldStabilityNote(3);
    expect(text).toContain('The Operational Stability values of 3 projects changed');
    expect(text).toContain('The saved values are kept');
    expect(text).toContain('Nothing was applied.');
  });

  it('says the saved value is kept and the new one is not applied', () => {
    const text = heldStabilityNote(2);
    expect(text).toContain('flagged for review');
    expect(text).toContain('saved → new');
  });
});
