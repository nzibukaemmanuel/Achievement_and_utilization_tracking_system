export interface TabItem {
  label: string;
  route: string;
  /** When false the tab is hidden. Omit or pass true to show it. */
  visible?: boolean;
  /** Extra Tailwind classes applied to this tab's anchor element. */
  extraClass?: string;
  queryParamsHandling?: 'merge' | 'preserve' | '';
}
