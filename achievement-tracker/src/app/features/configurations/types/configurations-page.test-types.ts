export type PageInternals = {
  searchQuery: { (): string; set(v: string): void };
  selectedStatus: { (): string; set(v: string): void };
  pendingDeleteId: { (): string | null; set(v: string | null): void };
  openMenuId: { (): string | null; set(v: string | null): void };
  confirmDelete(): void;
};

export type FilterInternals = {
  dropdownOpen: { (): boolean; set(v: boolean): void };
  selectedValue: { (): string | null; set(v: string | null): void };
  selectedLabel: () => string;
  toggle(): void;
  select(value: string): void;
};
