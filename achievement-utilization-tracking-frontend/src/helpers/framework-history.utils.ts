import type {
  ProjectFrameworkAssignmentEvent,
  ProjectFrameworkHistoryRow,
  ProjectFrameworkScoreSnapshot,
  ProjectPiHistoryItem,
} from '@core/types/project.types';

const NONE = '—';

const formatDay = (iso: string): string =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

/**
 * The rows of a project's Program Increment table. Every framework the project was scored with
 * gets a row of its own, so a replacement leaves the earlier assignment in the list; a framework
 * stops applying when it is replaced, or when the backend reports it ended (its PI is completed).
 * A framework the backend replaced is no longer an assignment of its own: its score snapshot goes
 * on the PI's current assignment, so that row's card can list it. A PI the project has no
 * framework in still gets a row, after the assignments.
 */
export function buildFrameworkHistory(
  pis: readonly ProjectPiHistoryItem[],
  events: readonly ProjectFrameworkAssignmentEvent[],
  frameworkName: (id: string) => string,
  snapshots: readonly ProjectFrameworkScoreSnapshot[] = [],
): ProjectFrameworkHistoryRow[] {
  const piById = new Map(pis.map((pi) => [pi.id, pi]));
  const newestFirst = [...events].sort((a, b) => b.assignedAt.localeCompare(a.assignedAt));

  const assigned = newestFirst.map((event, i): ProjectFrameworkHistoryRow => {
    const pi = piById.get(event.piPeriodId);
    // The nearest newer assignment in the same PI is the one that replaced this one.
    const replacedBy = newestFirst
      .slice(0, i)
      .filter((e) => e.piPeriodId === event.piPeriodId)
      .at(-1);
    const ended = replacedBy?.assignedAt ?? event.endedAt;
    const replacements = replacedBy
      ? []
      : snapshots.filter((snapshot) => snapshot.piPeriodId === event.piPeriodId);
    return {
      id: event.id,
      code: pi?.code ?? NONE,
      status: pi?.status ?? NONE,
      framework: frameworkName(event.frameworkId),
      assignmentDate: event.assignedAt ? formatDay(event.assignedAt) : NONE,
      endDate: ended ? formatDay(ended) : null,
      isCurrent: !replacedBy && event.isCurrent,
      assignedBy: event.assignedBy,
      piId: event.piPeriodId,
      frameworkId: event.frameworkId,
      replaced: !!replacedBy,
      ...(replacements.length > 0 && { replacements }),
    };
  });

  const piIdsWithFramework = new Set(events.map((e) => e.piPeriodId));
  const withoutFramework = pis
    .filter((pi) => !piIdsWithFramework.has(pi.id))
    .map(
      (pi): ProjectFrameworkHistoryRow => ({
        id: `pi-${pi.id}`,
        code: pi.code,
        status: pi.status,
        framework: NONE,
        assignmentDate: NONE,
        endDate: null,
        isCurrent: false,
        assignedBy: NONE,
        piId: pi.id,
        frameworkId: null,
        replaced: false,
      }),
    );

  return [...assigned, ...withoutFramework];
}
