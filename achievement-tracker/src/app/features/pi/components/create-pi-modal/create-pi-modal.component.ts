import {
  ChangeDetectionStrategy,
  Component,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePickerComponent } from '@shared/components/date-picker/date-picker.component';
import { DropdownFilterComponent } from '@shared/components/dropdown-filter/dropdown-filter.component';
import { IconComponent } from '@shared/components/icon/icon.component';
import { ModalComponent } from '@shared/components/modal/modal.component';
import { FilterOption } from '@shared/types/filter-option';
import { CreatePiInput } from '@pi/types/pi.types';

@Component( {
  selector: 'auts-create-pi-modal',
  imports: [ FormsModule, DatePickerComponent, DropdownFilterComponent, IconComponent, ModalComponent ],
  templateUrl: './create-pi-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
} )
export class CreatePiModalComponent {
  public readonly scoringFrameworks = input<FilterOption[]>( [] );

  public readonly confirmed = output<CreatePiInput>();
  public readonly cancelled = output<void>();

  protected readonly startDate = signal<Date | null>( null );
  protected readonly endDate = signal<Date | null>( null );
  protected readonly selectedFramework = model<string>( '' );
  protected readonly submitted = signal( false );

  protected onStartDateChange( date: Date | null ): void {
    this.startDate.set( date );
  }

  protected onEndDateChange( date: Date | null ): void {
    this.endDate.set( date );
  }

  protected onSave(): void {
    this.submitted.set( true );
    this.confirmed.emit( {
      startDate: this.startDate(),
      endDate: this.endDate(),
      scoringFrameworkId: this.selectedFramework(),
    } );
  }

  protected onCancel(): void {
    this.cancelled.emit();
  }
}
