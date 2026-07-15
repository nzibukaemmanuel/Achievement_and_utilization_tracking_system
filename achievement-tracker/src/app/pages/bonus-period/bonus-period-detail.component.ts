import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { CardComponent } from '@shared/ui-kit/card/card.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { TabNavComponent } from '@shared/ui-kit/tab-nav/tab-nav.component';
import { BonusPeriodDetailStore } from '@store/bonus-period-detail.store';
import { ProjectsService } from '@core/services/resources/projects.service';
import { BONUS_PERIOD_DETAIL_TABS } from '@core/data/bonus-period.data';
import type { TabItem } from '@core/types/tab-nav.types';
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
    TabNavComponent,
  ],
  providers: [BonusPeriodDetailStore, ProjectsService],
  templateUrl: './bonus-period-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BonusPeriodDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly store = inject(BonusPeriodDetailStore);
  protected readonly tabs: TabItem[] = BONUS_PERIOD_DETAIL_TABS;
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

  protected onTabSelect(tab: string): void {
    const value = tab as BonusPeriodDetailTab;
    this.store.setTab(value);
    void this.router.navigate([], { queryParams: { tab: value }, queryParamsHandling: 'merge' });
  }
}
