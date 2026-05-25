import type { ScoringFramework } from './scoring-framework.types';

export type PageInternals = {
  searchQuery: { (): string; set(v: string): void };
  selectedStatus: { (): string; set(v: string): void };
  pendingDeleteId: { (): string | null; set(v: string | null): void };
  openMenuId: { (): string | null; set(v: string | null): void };
  viewingFramework: { (): ScoringFramework | null; set(v: ScoringFramework | null): void };
  hasFrameworks: () => boolean;
  filteredFrameworks: () => ScoringFramework[];
  rowActions: {
    label: string;
    handler: (f: ScoringFramework) => void;
    show?: (f: ScoringFramework) => boolean;
  }[];
  onSearch(value: string): void;
  onStatusFilter(value: string): void;
  toggleMenu(id: string): void;
  closeMenu(): void;
  confirmDelete(): void;
};

export type FilterInternals = {
  dropdownOpen: { (): boolean; set(v: boolean): void };
  selectedValue: { (): string | null; set(v: string | null): void };
  selectedLabel: () => string;
  toggle(): void;
  select(value: string): void;
};
