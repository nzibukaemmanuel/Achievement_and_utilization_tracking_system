export interface TabItem {
  label: string;
  /** Route to navigate to. Omit for a click-based (non-route) tab. */
  route?: string;
  /** Identifier emitted via (tabSelected) for click-based tabs. Defaults to `label` if omitted. */
  value?: string;
  /** When false the tab is hidden. Omit or pass true to show it. */
  visible?: boolean;
  /** Extra Tailwind classes applied to this tab's anchor/button element. */
  extraClass?: string;
  queryParamsHandling?: 'merge' | 'preserve' | '';
}
