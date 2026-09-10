import {
  focusGridSibling,
  focusNextMatch,
  focusSibling,
  getFocusableElements,
} from './keyboard-nav.utils';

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

/** jsdom never computes real layout, so `offsetParent` is always null — stub it to simulate a rendered (visible) element. */
function markVisible(el: HTMLElement): void {
  Object.defineProperty(el, 'offsetParent', { value: document.body, configurable: true });
}

describe('getFocusableElements', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('returns visible, non-disabled focusable elements in DOM order', () => {
    const { container, inputs } = buildInputs(2);
    const button = document.createElement('button');
    container.appendChild(button);
    [...inputs, button].forEach(markVisible);

    expect(getFocusableElements(container)).toEqual([inputs[0], inputs[1], button]);
  });

  it('excludes disabled elements and tabindex="-1" elements', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const disabledButton = document.createElement('button');
    disabledButton.disabled = true;
    const unfocusableDiv = document.createElement('div');
    unfocusableDiv.setAttribute('tabindex', '-1');
    const okButton = document.createElement('button');
    container.append(disabledButton, unfocusableDiv, okButton);
    [disabledButton, unfocusableDiv, okButton].forEach(markVisible);

    expect(getFocusableElements(container)).toEqual([okButton]);
  });

  it('excludes elements hidden via display:none', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const hiddenButton = document.createElement('button');
    hiddenButton.style.display = 'none';
    container.appendChild(hiddenButton);

    expect(getFocusableElements(container)).toEqual([]);
  });
});

describe('focusSibling', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('moves focus to the next sibling and wraps around at the end', () => {
    const { container, inputs } = buildInputs(3);
    inputs[2].focus();

    const moved = focusSibling(container, inputs[2], '.target', 1);

    expect(moved).toBe(true);
    expect(document.activeElement).toBe(inputs[0]);
  });

  it('moves focus to the previous sibling and wraps around at the start', () => {
    const { container, inputs } = buildInputs(3);
    inputs[0].focus();

    const moved = focusSibling(container, inputs[0], '.target', -1);

    expect(moved).toBe(true);
    expect(document.activeElement).toBe(inputs[2]);
  });

  it('returns false when there are no matches', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const detached = document.createElement('input');

    const moved = focusSibling(container, detached, '.target', 1);

    expect(moved).toBe(false);
  });
});

describe('focusGridSibling', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  // A 3-column grid of 7 cells:
  //   0  1  2
  //   3  4  5
  //   6
  const buildGrid = (): { container: HTMLDivElement; cells: HTMLButtonElement[] } => {
    const container = document.createElement('div');
    const cells: HTMLButtonElement[] = [];
    for (let i = 0; i < 7; i++) {
      const cell = document.createElement('button');
      cell.className = 'cell';
      container.appendChild(cell);
      cells.push(cell);
    }
    document.body.appendChild(container);
    return { container, cells };
  };

  it('ArrowRight moves to the next cell', () => {
    const { container, cells } = buildGrid();
    cells[0].focus();
    const moved = focusGridSibling(container, cells[0], '.cell', 3, 'ArrowRight');
    expect(moved).toBe(true);
    expect(document.activeElement).toBe(cells[1]);
  });

  it('ArrowLeft moves to the previous cell', () => {
    const { container, cells } = buildGrid();
    cells[1].focus();
    const moved = focusGridSibling(container, cells[1], '.cell', 3, 'ArrowLeft');
    expect(moved).toBe(true);
    expect(document.activeElement).toBe(cells[0]);
  });

  it('ArrowDown moves one row down (index + columns)', () => {
    const { container, cells } = buildGrid();
    cells[1].focus();
    const moved = focusGridSibling(container, cells[1], '.cell', 3, 'ArrowDown');
    expect(moved).toBe(true);
    expect(document.activeElement).toBe(cells[4]);
  });

  it('ArrowUp moves one row up (index - columns)', () => {
    const { container, cells } = buildGrid();
    cells[4].focus();
    const moved = focusGridSibling(container, cells[4], '.cell', 3, 'ArrowUp');
    expect(moved).toBe(true);
    expect(document.activeElement).toBe(cells[1]);
  });

  it('clamps at the last cell instead of wrapping on ArrowRight/ArrowDown', () => {
    const { container, cells } = buildGrid();
    cells[6].focus();
    expect(focusGridSibling(container, cells[6], '.cell', 3, 'ArrowRight')).toBe(false);
    expect(focusGridSibling(container, cells[6], '.cell', 3, 'ArrowDown')).toBe(false);
    expect(document.activeElement).toBe(cells[6]);
  });

  it('clamps at the first cell instead of wrapping on ArrowLeft/ArrowUp', () => {
    const { container, cells } = buildGrid();
    cells[0].focus();
    expect(focusGridSibling(container, cells[0], '.cell', 3, 'ArrowLeft')).toBe(false);
    expect(focusGridSibling(container, cells[0], '.cell', 3, 'ArrowUp')).toBe(false);
    expect(document.activeElement).toBe(cells[0]);
  });

  it('Home moves to the start of the current row', () => {
    const { container, cells } = buildGrid();
    cells[5].focus();
    const moved = focusGridSibling(container, cells[5], '.cell', 3, 'Home');
    expect(moved).toBe(true);
    expect(document.activeElement).toBe(cells[3]);
  });

  it('End moves to the end of the current row, clamped to the last existing cell', () => {
    const { container, cells } = buildGrid();
    cells[6].focus();
    const moved = focusGridSibling(container, cells[6], '.cell', 3, 'End');
    expect(moved).toBe(false);

    cells[3].focus();
    const movedFromRowStart = focusGridSibling(container, cells[3], '.cell', 3, 'End');
    expect(movedFromRowStart).toBe(true);
    expect(document.activeElement).toBe(cells[5]);
  });

  it('returns false when current is not found among the matches', () => {
    const { container } = buildGrid();
    const detached = document.createElement('button');

    const moved = focusGridSibling(container, detached, '.cell', 3, 'ArrowRight');

    expect(moved).toBe(false);
  });
});
