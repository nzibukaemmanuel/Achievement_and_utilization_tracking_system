import { focusNextMatch } from './keyboard-nav.utils';

function buildInputs(count: number): { container: HTMLDivElement; inputs: HTMLInputElement[] } {
  const container = document.createElement('div');
  const inputs: HTMLInputElement[] = [];
  for (let i = 0; i < count; i++) {
    const input = document.createElement('input');
    input.className = 'target';
    container.appendChild(input);
    inputs.push(input);
  }
  document.body.appendChild(container);
  return { container, inputs };
}

describe('focusNextMatch', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('moves focus to the next matching element and selects its text', () => {
    const { container, inputs } = buildInputs(3);
    inputs[0].value = '0.50';
    inputs[0].focus();

    const moved = focusNextMatch(container, inputs[0], '.target');

    expect(moved).toBe(true);
    expect(document.activeElement).toBe(inputs[1]);
  });

  it('returns false and leaves focus in place when current is the last match', () => {
    const { container, inputs } = buildInputs(2);
    inputs[1].focus();

    const moved = focusNextMatch(container, inputs[1], '.target');

    expect(moved).toBe(false);
    expect(document.activeElement).toBe(inputs[1]);
  });

  it('returns false when current is not found among the matches', () => {
    const { container } = buildInputs(2);
    const detached = document.createElement('input');

    const moved = focusNextMatch(container, detached, '.target');

    expect(moved).toBe(false);
  });

  it('skips elements that do not match the selector', () => {
    const { container, inputs } = buildInputs(2);
    const divider = document.createElement('div');
    container.insertBefore(divider, inputs[1]);

    const moved = focusNextMatch(container, inputs[0], '.target');

    expect(moved).toBe(true);
    expect(document.activeElement).toBe(inputs[1]);
  });
});
