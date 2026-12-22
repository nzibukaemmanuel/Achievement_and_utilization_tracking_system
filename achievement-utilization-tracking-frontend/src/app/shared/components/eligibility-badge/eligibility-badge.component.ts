import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  DEFAULT_ELIGIBILITY_BADGE_CLASSES,
  ELIGIBILITY_NOT_SET_LABEL,
  ELIGIBILITY_BADGE_CLASSES,
  ELIGIBILITY_LABELS,
} from '@core/data/bonus-eligibility.data';
import type { BonusEligibility } from '@core/types/bonus-eligibility.types';

const BASE_CLASSES =
  'inline-flex items-center rounded-md px-3 py-0.5 font-inter text-sm font-medium';

@Component({
  selector: 'auts-eligibility-badge',
  template: ` <span [class]="classes()" data-testid="eligibility-badge">{{ label() }}</span> `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EligibilityBadgeComponent {
  public readonly status = input<BonusEligibility | null | undefined>(null);

  protected readonly label = computed(() => {
    const status = this.status();
    return status ? ELIGIBILITY_LABELS[status] : ELIGIBILITY_NOT_SET_LABEL;
  });

  protected readonly classes = computed(() => {
    const status = this.status();
    const colors = status ? ELIGIBILITY_BADGE_CLASSES[status] : DEFAULT_ELIGIBILITY_BADGE_CLASSES;
    return `${BASE_CLASSES} ${colors}`;
  });
}
