import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { CardComponent } from '@shared/ui-kit/card/card.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { BonusPeriodDetailStore } from '@store/bonus-period-detail.store';
import { ProjectsService } from '@core/services/resources/projects.service';
import { BONUS_PERIOD_DETAIL_TABS } from '@core/data/bonus-period.data';
import type { BonusPeriodDetailTab } from '@core/types/store.types';
import type { BonusPeriodProjectScore } from '@core/types/bonus-period.types';
import type { TableColumn } from '@core/types/table.types';
import { PAGE_SIZE } from '@helpers/pagination.utils';
import { formatMonthYear, shortMonth } from '@helpers/date.utils';

@Component({
  selector: 'auts-bonus-period-detail',
  imports: [
    BreadcrumbComponent,
    CardComponent,
    IconComponent,
    TableComponent,
    PaginationComponent,
    SpinnerComponent,
  ],
  providers: [BonusPeriodDetailStore, ProjectsService],
  templateUrl: './bonus-period-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BonusPeriodDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly store = inject(BonusPeriodDetailStore);
  protected readonly tabs = BONUS_PERIOD_DETAIL_TABS;
  protected readonly pageSize = PAGE_SIZE;

  protected readonly bonusPeriodRange = computed(() => {
    const bp = this.store.bonusPeriod();
    if (!bp) return '—';
    const start = shortMonth(bp.startDate);
    return bp.endDate ? `${start} - ${shortMonth(bp.endDate)}` : start;
  });

  protected readonly createdAtLabel = computed(() => {
    const createdAt = this.store.bonusPeriod()?.createdAt;
    return createdAt ? formatMonthYear(createdAt) : '—';
  });

  protected readonly piPeriodLabel = computed(() => {
    const piPeriod = this.store.bonusPeriod()?.piPeriod;
    if (!piPeriod) return '—';
    const start = shortMonth(piPeriod.startDate);
    const range = piPeriod.endDate ? `${start} - ${shortMonth(piPeriod.endDate)}` : start;
    return `${piPeriod.code} (${range})`;
  });

  protected readonly projectColumns: readonly TableColumn<BonusPeriodProjectScore>[] = [
    { header: 'Project', cell: (p) => p.name },
    { header: 'Target Achievement', cell: (p) => String(p.targetAchievement) },
  ];

  public ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    void this.store.load(id);
    const tab = this.route.snapshot.queryParamMap.get('tab') as BonusPeriodDetailTab | null;
    if (tab === 'client' || tab === 'internal') this.store.setTab(tab);
  }

  protected onTabSelect(tab: BonusPeriodDetailTab): void {
    this.store.setTab(tab);
    void this.router.navigate([], { queryParams: { tab }, queryParamsHandling: 'merge' });
  }

  protected tabClass(tab: BonusPeriodDetailTab): string {
    const base =
      'flex flex-1 flex-col items-center justify-center px-4 py-3 font-inter text-sm font-medium text-brandDarkBlue transition-colors';
    return this.store.activeTab() === tab
      ? `${base} -mb-px border-b-2 border-brandDarkBlue-800`
      : base;
  }
}
