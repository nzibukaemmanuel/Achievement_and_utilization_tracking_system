import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { DatePickerComponent } from '@shared/ui-kit/date-picker/date-picker.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { BadgeComponent } from '@shared/ui-kit/badge/badge.component';
import type { ClockItSyncDisplay } from '@helpers/clock-it-sync.utils';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

@Component({
  selector: 'auts-clock-it-toolbar',
  imports: [SearchBarComponent, DatePickerComponent, BadgeComponent],
  templateUrl: './clock-it-toolbar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClockItToolbarComponent {
  public readonly searchQuery = input('');
  public readonly lastSyncedDate = input('');
  /** How the latest sync ended; null when no outcome is known, so no status is shown. */
  public readonly syncStatus = input<ClockItSyncDisplay | null>(null);

  public readonly searchChange = output<string>();
  public readonly periodChange = output<string>();

  protected readonly selectedPickerDate = signal<Date | null>(null);

  protected onDateSelected(date: Date | null): void {
    this.selectedPickerDate.set(date);
    if (!date) {
      this.periodChange.emit('');
      return;
    }
    const period = `${MONTH_NAMES[date.getMonth()]}-${date.getFullYear()}`;
    this.periodChange.emit(period);
  }
}
