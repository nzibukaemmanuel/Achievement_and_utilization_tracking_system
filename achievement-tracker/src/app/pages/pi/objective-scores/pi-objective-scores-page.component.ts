import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { ConfirmDeleteModalComponent } from '@shared/components/confirm-delete-modal/confirm-delete-modal.component';
import { PiObjectiveScoresStore } from '@store/pi-objective-scores.store';
import type { ObjectiveScoreRow } from '@core/types/project.types';
import { HasRoleDirective } from '@core/directives/has-role.directive';
import { NumericOnlyDirective } from '@core/directives/numeric-only.directive';
import { AlphanumericDirective } from '@core/directives/alphanumeric.directive';
import { DELIVERY_COACH_ONLY } from '@helpers/permissions';

@Component({
  selector: 'auts-pi-objective-scores-page',
  imports: [
    BreadcrumbComponent,
    ButtonComponent,
    SpinnerComponent,
    ConfirmDeleteModalComponent,
    HasRoleDirective,
    NumericOnlyDirective,
    AlphanumericDirective,
  ],
  providers: [PiObjectiveScoresStore],
  templateUrl: './pi-objective-scores-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PiObjectiveScoresPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  protected readonly store = inject(PiObjectiveScoresStore);
  protected readonly deliveryCoachOnly = DELIVERY_COACH_ONLY;
  protected readonly isSaveDisabled = computed(
    () =>
      this.store.saving() ||
      this.store.loading() ||
      this.store.hasErrors() ||
      !this.store.allRowsFilled(),
  );

  private readonly piId = this.route.snapshot.paramMap.get('id') ?? '';
  private readonly projectId = this.route.snapshot.queryParamMap.get('projectId');
  private readonly returnTab = this.route.snapshot.queryParamMap.get('tab') ?? 'projects';

  public ngOnInit(): void {
    void this.store.init(this.piId, this.projectId, this.returnTab);
  }

  protected onScoreInput(
    rowId: string,
    field: keyof Pick<ObjectiveScoreRow, 'objective' | 'objectiveScore' | 'businessValue'>,
    event: Event,
  ): void {
    const value = (event.target as HTMLInputElement | null)?.value ?? '';
    this.store.updateRow(rowId, field, value);
  }
}
