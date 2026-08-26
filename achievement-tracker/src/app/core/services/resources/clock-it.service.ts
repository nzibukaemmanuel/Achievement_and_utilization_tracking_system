import { Injectable, Signal, inject, signal, computed } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '@core/services/toast/toast.service';
import type { ClockItEntry } from '@core/types/clock-it.types';
import { ClockItFilters } from '@core/types/resource.types';
import { GET_CLOCK_IT_ENTRIES, GET_PI_PERIODS } from '@graphql/queries/resource.queries';
import { toInitials } from '@helpers/string.utils';
import { SYNC_CLOCK_IT_ENTRIES } from '@graphql/mutations/resource.mutations';
import type { GetClockItEntriesResponse, SyncClockItEntriesVars } from '@core/types/resource.types';
import { MONTH_NAMES } from '@core/data/date.data';
import { buildPageNumbers, PAGE_SIZE } from '@helpers/pagination.utils';
import type { PageMeta } from '@core/types/gql-page.types';
import { PiStatus } from '@core/types/pi.types';

const LARGE_PAGE = { page: 0, pageSize: 1000 };
const EMPTY_PAGE_META: PageMeta = { totalElements: 0, totalPages: 1, currentPage: 0 };

@Injectable()
export class ClockItService {
  public readonly entries: Signal<readonly ClockItEntry[]>;
  public readonly loading: Signal<boolean>;

  public readonly searchQuery = signal('');
  public readonly periodFilter = signal('');

  public readonly currentPage = signal(1);
  public readonly pageSize = signal(PAGE_SIZE);
  public readonly tableMeta = signal<PageMeta>(EMPTY_PAGE_META);
  public readonly tableLoading = signal(false);

  private readonly _entries = signal<readonly ClockItEntry[]>([]);
  private readonly _loading = signal(false);
  private _month: number | null = null;
  private _year: number | null = null;

  private readonly _apollo = inject(Apollo);
  private readonly _toast = inject(ToastService);

  public readonly filteredEntries = computed(() => {
    const q = this.searchQuery().toLowerCase();
    if (!q) return this.entries();
    return this.entries().filter(
      (e) => e.employeeName.toLowerCase().includes(q) || e.projectName.toLowerCase().includes(q),
    );
  });

  public readonly totalPages = computed(() => Math.max(1, this.tableMeta().totalPages));
  public readonly pageRangeEnd = computed(() =>
    Math.min(this.currentPage() * this.pageSize(), this.tableMeta().totalElements),
  );
  public readonly pageNumbers = computed(() =>
    buildPageNumbers(this.totalPages(), this.currentPage()),
  );

  constructor() {
    this.entries = this._entries.asReadonly();
    this.loading = this._loading.asReadonly();
  }

  public async load(filters: ClockItFilters): Promise<void> {
    this._loading.set(true);
    this.tableLoading.set(true);
    try {
      const { projectId, month, year } = filters;
      const result = await firstValueFrom(
        this._apollo.query<GetClockItEntriesResponse>({
          query: GET_CLOCK_IT_ENTRIES,
          variables: {
            input: {
              page: { page: this.currentPage() - 1, pageSize: this.pageSize() },
              ...(projectId ? { projectId } : {}),
              ...(month === null ? {} : { month }),
              ...(year === null ? {} : { year }),
            },
          },
        }),
      );
      if (!result.data) return;
      this._entries.set(
        result.data.clockitEntries.content.map((e) => ({
          id: e.id,
          employeeName: e.employee.fullName,
          employeeInitials: toInitials(e.employee.fullName),
          projectName: e.project.name,
          period: `${MONTH_NAMES[e.periodMonth - 1]}-${e.periodYear}`,
        })),
      );
      this.tableMeta.set(result.data.clockitEntries.meta ?? EMPTY_PAGE_META);
    } catch (error) {
      void error;
    } finally {
      this._loading.set(false);
      this.tableLoading.set(false);
    }
  }

  public async syncClockEntries(): Promise<void> {
    this._loading.set(true);
    try {
      const activePeriodId = await this.fetchActivePiPeriodId();
      if (!activePeriodId) {
        this._toast.error('No active PI period found. Cannot sync Clock-IT data.');
        return;
      }
      await firstValueFrom(
        this._apollo.mutate<unknown, SyncClockItEntriesVars>({
          mutation: SYNC_CLOCK_IT_ENTRIES,
          variables: { piPeriodId: activePeriodId },
        }),
      );
      await this.load({});
      this._toast.success('Clock-IT data synced successfully.');
    } catch (error) {
      void error;
    } finally {
      this._loading.set(false);
    }
  }

  public onSearch(value: string): void {
    this.searchQuery.set(value);
  }

  public onPeriodFilter(period: string): void {
    this.periodFilter.set(period);
    this.currentPage.set(1);
    if (period) {
      const [monthName, yearStr] = period.split('-');
      this._month = MONTH_NAMES.indexOf(monthName) + 1;
      this._year = Number(yearStr);
    } else {
      this._month = null;
      this._year = null;
    }
    void this.load({ month: this._month, year: this._year });
  }

  public goToPage(page: number): void {
    this.currentPage.set(page);
    void this.load({ month: this._month, year: this._year });
  }

  public nextPage(): void {
    const next = Math.min(this.currentPage() + 1, this.totalPages());
    if (next === this.currentPage()) return;
    this.currentPage.set(next);
    void this.load({ month: this._month, year: this._year });
  }

  public prevPage(): void {
    const prev = Math.max(this.currentPage() - 1, 1);
    if (prev === this.currentPage()) return;
    this.currentPage.set(prev);
    void this.load({ month: this._month, year: this._year });
  }

  public setPageSize(size: number): void {
    this.pageSize.set(size);
    this.currentPage.set(1);
    void this.load({ month: this._month, year: this._year });
  }

  private async fetchActivePiPeriodId(): Promise<string | null> {
    const result = await firstValueFrom(
      this._apollo.query<{ piPeriods: { content: { id: string; status: PiStatus }[] } }>({
        query: GET_PI_PERIODS,
        variables: { input: { page: LARGE_PAGE } },
      }),
    );
    const active = result.data?.piPeriods?.content?.find((p) => p.status === 'ONGOING');
    return active?.id ?? null;
  }
}
