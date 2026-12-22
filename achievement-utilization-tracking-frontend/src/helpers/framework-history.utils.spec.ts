import { describe, expect, it } from 'vitest';
import { buildFrameworkHistory } from './framework-history.utils';
import type {
  ProjectFrameworkAssignmentEvent,
  ProjectFrameworkScoreSnapshot,
  ProjectPiHistoryItem,
} from '@core/types/project.types';

const name = (id: string) => ({ f1: 'Framework v1', f2: 'Framework v2' })[id] ?? 'Unknown';

const pi = (id: string, status: string, endDate: string | null = null): ProjectPiHistoryItem => ({
  id,
  code: `PI-${id}`,
  status,
  endDate,
});

const event = (
  id: string,
  piPeriodId: string,
  frameworkId: string,
  assignedAt: string,
  assignedBy = 'Ama Mensah',
  endedAt: string | null = null,
): ProjectFrameworkAssignmentEvent => ({
  id,
  piPeriodId,
  frameworkId,
  assignedBy,
  assignedAt,
  endedAt,
  isCurrent: endedAt === null,
});

const snapshot = (
  id: string,
  piPeriodId: string,
  frameworkId: string,
  replacedAt: string,
): ProjectFrameworkScoreSnapshot => ({
  id,
  piPeriodId,
  frameworkId,
  frameworkName: name(frameworkId),
  replacedAt,
  scores: {
    metrics: [{ id: 'm1', name: 'Quality', weight: 1, achievedScore: 88 }],
    targetAchievement: 91.2,
    targetComputedAt: '2025-11-01T08:00:00',
  },
});

describe('buildFrameworkHistory', () => {
  it('lists the framework, who assigned it and when', () => {
    const rows = buildFrameworkHistory(
      [pi('1', 'ONGOING')],
      [event('e1', '1', 'f1', '2025-10-12T09:00:00')],
      name,
    );

    expect(rows).toEqual([
      {
        id: 'e1',
        code: 'PI-1',
        status: 'ONGOING',
        framework: 'Framework v1',
        assignmentDate: 'Oct 12, 2025',
        endDate: null,
        isCurrent: true,
        assignedBy: 'Ama Mensah',
        piId: '1',
        frameworkId: 'f1',
        replaced: false,
      },
    ]);
  });

  it('ends an assignment on the day it was replaced and keeps both rows', () => {
    const rows = buildFrameworkHistory(
      [pi('1', 'ONGOING')],
      [
        event('e2', '1', 'f2', '2025-11-01T09:00:00', 'Kofi Boateng'),
        event('e1', '1', 'f1', '2025-10-12T09:00:00'),
      ],
      name,
    );

    expect(rows.map((r) => [r.framework, r.assignmentDate, r.endDate, r.isCurrent])).toEqual([
      ['Framework v2', 'Nov 1, 2025', null, true],
      ['Framework v1', 'Oct 12, 2025', 'Nov 1, 2025', false],
    ]);
    expect(rows.map((r) => r.replaced)).toEqual([false, true]);
    expect(rows[0].assignedBy).toBe('Kofi Boateng');
  });

  it('ends the assignment on the day the backend reports', () => {
    const [row] = buildFrameworkHistory(
      [pi('1', 'COMPLETED', '2026-01-15T00:00:00')],
      [event('e1', '1', 'f1', '2025-10-12T09:00:00', 'Ama Mensah', '2026-01-15T00:00:00')],
      name,
    );

    expect(row.endDate).toBe('Jan 15, 2026');
    expect(row.isCurrent).toBe(false);
  });

  it('keeps assignments in other PIs apart', () => {
    const rows = buildFrameworkHistory(
      [pi('1', 'COMPLETED', '2025-12-01T00:00:00'), pi('2', 'ONGOING')],
      [
        event('e1', '1', 'f1', '2025-03-01T09:00:00', 'Ama Mensah', '2025-12-01T00:00:00'),
        event('e2', '2', 'f2', '2025-10-12T09:00:00'),
      ],
      name,
    );

    expect(rows.map((r) => [r.code, r.framework, r.isCurrent])).toEqual([
      ['PI-2', 'Framework v2', true],
      ['PI-1', 'Framework v1', false],
    ]);
  });

  it('lists a PI without a framework after the assignments', () => {
    const rows = buildFrameworkHistory(
      [pi('1', 'UPCOMING'), pi('2', 'ONGOING')],
      [event('e1', '2', 'f1', '2025-10-12T09:00:00')],
      name,
    );

    expect(rows.map((r) => r.code)).toEqual(['PI-2', 'PI-1']);
    expect(rows[1]).toMatchObject({
      framework: '—',
      assignmentDate: '—',
      endDate: null,
      isCurrent: false,
      assignedBy: '—',
      piId: '1',
      frameworkId: null,
      replaced: false,
    });
  });

  it('keeps an assignment whose PI is no longer on the project', () => {
    const [row] = buildFrameworkHistory([], [event('e1', '9', 'f1', '2025-10-12T09:00:00')], name);

    expect(row).toMatchObject({ code: '—', status: '—', framework: 'Framework v1' });
  });

  it('is empty for a project with no PIs and no assignments', () => {
    expect(buildFrameworkHistory([], [], name)).toEqual([]);
  });

  describe('with replaced frameworks', () => {
    it('puts a replaced framework on the current assignment of its PI, not in a row of its own', () => {
      const old = snapshot('s1', '1', 'f1', '2025-11-01T09:00:00');
      const rows = buildFrameworkHistory(
        [pi('1', 'ONGOING')],
        [event('e1', '1', 'f2', '2025-10-12T09:00:00')],
        name,
        [old],
      );

      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ framework: 'Framework v2', isCurrent: true });
      expect(rows[0].replacements).toEqual([old]);
    });

    it('keeps the replaced frameworks of each PI on that PI', () => {
      const s1 = snapshot('s1', '1', 'f2', '2025-05-01T09:00:00');
      const s2 = snapshot('s2', '2', 'f1', '2025-11-01T09:00:00');
      const rows = buildFrameworkHistory(
        [pi('1', 'COMPLETED', '2025-12-01T00:00:00'), pi('2', 'ONGOING')],
        [
          event('e1', '1', 'f1', '2025-03-01T09:00:00', 'Ama Mensah', '2025-12-01T00:00:00'),
          event('e2', '2', 'f2', '2025-10-12T09:00:00'),
        ],
        name,
        [s1, s2],
      );

      expect(rows.map((r) => [r.code, r.replacements])).toEqual([
        ['PI-2', [s2]],
        ['PI-1', [s1]],
      ]);
    });

    it('lists several replacements of one PI in the order given', () => {
      const newer = snapshot('s2', '1', 'f1', '2025-11-02T09:00:00');
      const older = snapshot('s1', '1', 'f2', '2025-11-01T09:00:00');
      const [row] = buildFrameworkHistory(
        [pi('1', 'ONGOING')],
        [event('e1', '1', 'f2', '2025-10-12T09:00:00')],
        name,
        [newer, older],
      );

      expect(row.replacements?.map((r) => r.id)).toEqual(['s2', 's1']);
    });

    it('leaves a row without replacements when nothing was replaced', () => {
      const [row] = buildFrameworkHistory(
        [pi('1', 'ONGOING')],
        [event('e1', '1', 'f1', '2025-10-12T09:00:00')],
        name,
        [],
      );

      expect(row.replacements).toBeUndefined();
    });
  });
});
