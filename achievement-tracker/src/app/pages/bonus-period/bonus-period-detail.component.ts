import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { CardComponent } from '@shared/ui-kit/card/card.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { TabNavComponent } from '@shared/ui-kit/tab-nav/tab-nav.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { AddModalComponent } from '@shared/components/add-modal/add-modal.component';
import { TooltipComponent } from '@shared/ui-kit/tooltip/tooltip.component';
import { HasRoleDirective } from '@core/directives/has-role.directive';
import { BonusPeriodDetailStore } from '@store/bonus-period-detail.store';
import { ProjectsService } from '@core/services/resources/projects.service';
import { ADMIN_ONLY } from '@helpers/permissions';
import { BONUS_PERIOD_DETAIL_TABS, BONUS_PERIOD_STATUS_LABELS } from '@core/data/bonus-period.data';
import type { TabItem } from '@core/types/tab-nav.types';
import type { BonusPeriodDetailTab } from '@core/types/store.types';
import type { BonusPeriodProjectScore } from '@core/types/bonus-period.types';
import type { TableColumn } from '@core/types/table.types';
import { PAGE_SIZE } from '@helpers/pagination.utils';
import { formatMonthYear, shortMonth } from '@helpers/date.utils';

@Component({
  selector: 'auts-bonus-period-detail',
  imports: [
    NgTemplateOutlet,
    BreadcrumbComponent,
    CardComponent,
    IconComponent,
    TableComponent,
    PaginationComponent,
    SpinnerComponent,
    TabNavComponent,
    ButtonComponent,
    AddModalComponent,
    TooltipComponent,
    HasRoleDirective,
  ],
  providers: [BonusPeriodDetailStore, ProjectsService],
  templateUrl: './bonus-period-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:click)': 'onDocumentClick($event)' },
})
export class BonusPeriodDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly store = inject(BonusPeriodDetailStore);
  protected readonly tabs: TabItem[] = BONUS_PERIOD_DETAIL_TABS;
  protected readonly pageSize = PAGE_SIZE;
  protected readonly adminOnly = ADMIN_ONLY;

  protected readonly statusLabel = computed(() => {
    const status = this.store.bonusPeriod()?.status;
    return status ? (BONUS_PERIOD_STATUS_LABELS[status] ?? status) : '';
  });

  protected readonly statusBadgeClass = computed(() => {
    const classes: Record<string, string> = {
      ACTIVE: 'bg-brandSuccess-50 border-brandSuccess-100 text-brandSuccess-800',
      UPCOMING: 'bg-brandOrange-50 border-brandOrange-100 text-brandOrange-800',
      COMPUTING: 'bg-lightBlue-50 border-lightBlue-100 text-lightBlue-800',
      FINALIZED: 'bg-brandDarkBlue-50 border-brandDarkBlue-100 text-brandDarkBlue-800',
    };
    return (
      classes[this.store.bonusPeriod()?.status ?? ''] ??
      'bg-brandGray-50 border-brandGray-100 text-brandGray-800'
    );
  });

  protected readonly isFinalized = computed(() => this.store.bonusPeriod()?.status === 'FINALIZED');

  protected readonly addProjectTooltip = 'Not available for a finalized Utilization Period';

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

  protected toggleAddProjectDropdown(event: Event): void {
    event.stopPropagation();
    this.store.toggleAddProjectDropdown();
  }

  protected onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest?.('[data-add-project-dropdown]')) return;
    this.store.closeAllDropdowns();
  }
}
