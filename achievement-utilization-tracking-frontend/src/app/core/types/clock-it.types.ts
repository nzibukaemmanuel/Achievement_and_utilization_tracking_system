/** Display-layer Clock-IT entry — produced by ClockItService after mapping GQL responses. */
export interface ClockItEntry {
  readonly id: string;
  readonly employeeName: string;
  readonly employeeInitials: string;
  readonly projectName: string;
  readonly period: string;
}

/** Display-layer unmatched Clock-IT entry — one row of the unmatched entries table. */
export interface ClockItUnmatchedRow {
  readonly id: string;
  readonly clockitEmployeeId: string;
  readonly clockitProjectId: string;
  /** The AUTS project's name, or "—" when the project was not found. */
  readonly projectName: string;
  readonly period: string;
  readonly reasonLabel: string;
  readonly createdAt: string;
}
