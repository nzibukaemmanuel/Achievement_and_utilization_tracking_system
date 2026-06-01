import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { IconComponent } from '@shared/components/icon/icon.component';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
import { ConfirmDeleteModalComponent } from '@shared/components/confirm-delete-modal/confirm-delete-modal.component';
import { PiObjectiveScoresStore } from '@store/pi-objective-scores.store';
import type { ObjectiveScoreRow } from '@core/types/project.types';
import { HasRoleDirective } from '@shared/directives/has-role.directive';
import { DELIVERY_COACH_ONLY } from '@core/utils/permissions';

@Component({
  selector: 'auts-pi-objective-scores-page',
  imports: [
    BreadcrumbComponent,
    ButtonComponent,
    IconComponent,
    SpinnerComponent,
    ConfirmDeleteModalComponent,
    HasRoleDirective,
  ],
  providers: [PiObjectiveScoresStore],
  templateUrl: './pi-objective-scores-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PiObjectiveScoresPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  protected readonly store = inject(PiObjectiveScoresStore);
  protected readonly deliveryCoachOnly = DELIVERY_COACH_ONLY;

  private readonly piId = this.route.snapshot.paramMap.get('id') ?? '';
  private readonly projectId = this.route.snapshot.queryParamMap.get('projectId');

  public ngOnInit(): void {
    void this.store.init(this.piId, this.projectId);
  }

  protected onScoreInput(
    rowId: string,
    field: keyof Pick<ObjectiveScoreRow, 'objectiveScore' | 'businessValue'>,
    event: Event,
  ): void {
    const value = (event.target as HTMLInputElement | null)?.value ?? '';
    this.store.updateRow(rowId, field, value);
  }
}
