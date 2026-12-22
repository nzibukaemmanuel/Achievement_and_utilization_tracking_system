import { Injectable, computed, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import type { ClockItUnmatchedRow } from '@core/types/clock-it.types';
import type { PageMeta } from '@core/types/gql-page.types';
import type {
  ClockItUnmatchedVars,
  GetClockItUnmatchedEntriesResponse,
} from '@core/types/resource.types';
import { GET_CLOCK_IT_UNMATCHED_ENTRIES } from '@graphql/queries/resource.queries';
import { mapUnmatchedEntry, toFilterNumber } from '@helpers/clock-it-unmatched.utils';
import { buildPageNumbers, PAGE_SIZE } from '@helpers/pagination.utils';

export const UNMATCHED_LOAD_ERROR = 'Could not load the unmatched Clock-IT entries.';

const EMPTY_PAGE_META: PageMeta = { totalElements: 0, totalPages: 1, currentPage: 0 };

/**
 * The Clock-IT entries the sync could not match to an AUTS employee or project. Filtered by year
 * and month, paged by the backend, and shown in the order it returns them (newest period first).
 */
@Injectable()
export class ClockItUnmatchedService {
  private readonly _apollo = inject(Apollo);

  private readonly _rows = signal<readonly ClockItUnmatchedRow[]>([]);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);
  private readonly _meta = signal<PageMeta>(EMPTY_PAGE_META);
  private _requestId = 0;

  /** The selected filter values as the dropdowns hold them; empty when none is picked. */
  public readonly year = signal('');
  public readonly month = signal('');
  public readonly currentPage = signal(1);
  public readonly pageSize = signal(PAGE_SIZE);

  public readonly rows = this._rows.asReadonly();
  public readonly loading = this._loading.asReadonly();
  public readonly error = this._error.asReadonly();

  public readonly totalElements = computed(() => this._meta().totalElements);
  public readonly totalPages = computed(() => Math.max(1, this._meta().totalPages));
  public readonly pageRangeEnd = computed(() =>
    Math.min(this.currentPage() * this.pageSize(), this.totalElements()),
  );
  public readonly pageNumbers = computed(() =>
    buildPageNumbers(this.totalPages(), this.currentPage()),
  );
  public readonly hasFilters = computed(() => this.year() !== '' || this.month() !== '');

  public async load(): Promise<void> {
    const requestId = ++this._requestId;
    this._loading.set(true);
    this._error.set(null);
    try {
      const { data } = await firstValueFrom(
        this._apollo.query<GetClockItUnmatchedEntriesResponse, ClockItUnmatchedVars>({
          query: GET_CLOCK_IT_UNMATCHED_ENTRIES,
          variables: this._variables(),
          fetchPolicy: 'network-only',
        }),
      );
      if (requestId !== this._requestId) return;
      const page = data?.clockitUnmatchedEntries;
      this._rows.set(page ? page.content.map(mapUnmatchedEntry) : []);
      this._meta.set(page?.meta ?? EMPTY_PAGE_META);
    } catch {
      if (requestId !== this._requestId) return;
      this._rows.set([]);
      this._meta.set(EMPTY_PAGE_META);
      this._error.set(UNMATCHED_LOAD_ERROR);
    } finally {
      if (requestId === this._requestId) this._loading.set(false);
    }
  }

  public setYear(value: string | null): void {
    this.year.set(value ?? '');
    this._restart();
  }

  public setMonth(value: string | null): void {
    this.month.set(value ?? '');
    this._restart();
  }

  public clearFilters(): void {
    this.year.set('');
    this.month.set('');
    this._restart();
  }

  public goToPage(page: number): void {
    if (page === this.currentPage()) return;
    this.currentPage.set(page);
    void this.load();
  }

  public nextPage(): void {
    this.goToPage(Math.min(this.currentPage() + 1, this.totalPages()));
  }

  public prevPage(): void {
    this.goToPage(Math.max(this.currentPage() - 1, 1));
  }

  public setPageSize(size: number): void {
    this.pageSize.set(size);
    this._restart();
  }

  private _restart(): void {
    this.currentPage.set(1);
    void this.load();
  }

  /** Year and month go only when picked, and no sort is sent, so the backend's order is kept. */
  private _variables(): ClockItUnmatchedVars {
    const year = toFilterNumber(this.year());
    const month = toFilterNumber(this.month());
    return {
      ...(year === null ? {} : { year }),
      ...(month === null ? {} : { month }),
      page: { page: this.currentPage() - 1, pageSize: this.pageSize() },
    };
  }
}
