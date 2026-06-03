/** Display-layer Clock-IT entry — produced by ClockItService after mapping GQL responses. */
export interface ClockItEntry {
  readonly id: string;
  readonly employeeName: string;
  readonly employeeInitials: string;
  readonly projectName: string;
  readonly period: string;
}
