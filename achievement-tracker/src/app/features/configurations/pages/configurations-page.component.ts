import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Blocks, ChevronDown, LucideAngularModule, Plus, Search } from 'lucide-angular';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';

@Component({
  selector: 'auts-configurations-page',
  imports: [LucideAngularModule, EmptyStateComponent],
  template: `
    <section class="flex flex-col gap-6 p-4 sm:p-6">
      <!-- Header: title + CTAs (stack on mobile, row on sm+) -->
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 class="font-poppins text-2xl font-bold text-brandDarkBlue-800">
          Configurations
        </h1>

        <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
          <button
            type="button"
            class="flex items-center justify-center gap-1 rounded-md border border-brandDarkBlue-700 px-3 py-2 font-inter text-sm font-medium text-brandDarkBlue-700 transition-colors hover:bg-brandBase-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandDarkBlue disabled:cursor-not-allowed disabled:opacity-50"
          >
            <lucide-icon [img]="Blocks" [size]="14" aria-hidden="true" />
            Bulk import
          </button>

          <button
            type="button"
            class="flex items-center justify-center gap-1 rounded-md bg-brandDarkBlue px-3 py-2 font-inter text-sm font-medium text-brandBase-50 transition-colors hover:bg-brandDarkBlue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandOrange disabled:cursor-not-allowed disabled:opacity-50"
          >
            <lucide-icon [img]="Plus" [size]="14" aria-hidden="true" />
            Add Configuration
          </button>
        </div>
      </div>

      <!-- Toolbar: search + filter (Figma Frame 967 — 364px + 158px, gap 16px) -->
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center">
        <!-- Search input (Figma: 364x45, flex row, padding 12 16, gap 10) -->
        <label for="search-configurations" class="sr-only">
          Search by framework name
        </label>
        <div
          class="flex h-11 w-full items-center gap-2.5 rounded-lg border border-brandDarkBlue-100 bg-brandGray-50 px-4 py-3 transition-colors focus-within:border-brandDarkBlue focus-within:ring-2 focus-within:ring-brandDarkBlue/20 sm:w-91"
        >
          <lucide-icon
            [img]="Search"
            [size]="16"
            aria-hidden="true"
            class="shrink-0 text-brandDarkBlue-300"
          />
          <input
            id="search-configurations"
            type="search"
            placeholder="Search by framework name"
            class="min-w-0 flex-1 bg-transparent font-inter text-sm text-brandDarkBlue placeholder:text-brandDarkBlue-300 focus:outline-none"
          />
        </div>

        <!-- Filter dropdown (Figma Input: 158x45, flex row, padding 12 16, gap 10) -->
        <label for="filter-status" class="sr-only">Filter by Status</label>
        <div
          class="flex h-11 w-full items-center gap-2.5 rounded-lg border border-brandDarkBlue-100 bg-brandGray-50 px-4 py-3 transition-colors focus-within:border-brandDarkBlue focus-within:ring-2 focus-within:ring-brandDarkBlue/20 sm:w-40"
        >
          <select
            id="filter-status"
            class="min-w-0 flex-1 cursor-pointer appearance-none bg-transparent font-inter text-sm text-brandDarkBlue-300 focus:outline-none"
          >
            <option value="">Filter by Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <lucide-icon
            [img]="ChevronDown"
            [size]="16"
            aria-hidden="true"
            class="pointer-events-none shrink-0 text-brandDarkBlue-300"
          />
        </div>
      </div>

      <!-- Empty state card (Advanced Table from Figma: min-h 505px) -->
      <div
        class="flex min-h-128 flex-1 flex-col rounded border border-brandDarkBlue-50 bg-brandBase-50"
      >
        <auts-empty-state
          title="Nothing Here Yet"
          description="You haven’t added any items. Get started by creating your first entry."
          illustrationSrc="no-data-illustration.png"
        />
      </div>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfigurationsPageComponent {
  protected readonly Blocks = Blocks;
  protected readonly Plus = Plus;
  protected readonly Search = Search;
  protected readonly ChevronDown = ChevronDown;
}
