import type { Signal, WritableSignal } from '@angular/core';

export interface FilterInternals {
  dropdownOpen: WritableSignal<boolean>;
  selectedValue: WritableSignal<string | null>;
  selectedLabel: Signal<string>;
  toggle(): void;
  select(value: string): void;
}
