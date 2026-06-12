import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import type { BonusMonthlyEntry, BonusMonthlyGroup } from '@core/types/bonus-scores.types';
import { MONTH_NAMES } from '@core/data/date.data';

@Component( {
  selector: 'auts-employee-bonus-detail-modal',
  imports: [ButtonComponent, IconComponent],
  templateUrl: './employee-bonus-detail-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closed.emit()',
    role: 'dialog',
    'aria-modal': 'true',
  },
} )
export class EmployeeBonusDetailModalComponent {
  public readonly group = input.required<BonusMonthlyGroup>();
  public readonly piPeriodCode = input.required<string>();

  public readonly closed = output<void>();

  private readonly elementRef = inject( ElementRef<HTMLElement> );

  protected readonly employee = computed( () => this.group().primary.employee );
  protected readonly seniorityLevel = computed( () => this.group().primary.seniorityLevel );

  protected readonly initials = computed( () =>
    this.employee().fullName
      .split( ' ' )
      .map( ( n ) => n[0] ?? '' )
      .slice( 0, 2 )
      .join( '' )
      .toUpperCase(),
  );

  protected readonly entries = computed( (): BonusMonthlyEntry[] => {
    const { primary, extras } = this.group();
    return [primary, ...extras].sort(
      ( a, b ) => ( a.periodYear * 100 + a.periodMonth ) - ( b.periodYear * 100 + b.periodMonth ),
    );
  } );

  protected monthName( month: number ): string {
    return MONTH_NAMES[month - 1] ?? '';
  }

  @HostListener( 'document:keydown.tab', ['$event'] )
  protected trapFocus( event: Event ): void {
    const ke = event as KeyboardEvent;
    const hostEl = this.elementRef.nativeElement as HTMLElement;
    const focusable = Array.from(
      hostEl.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter( ( el ) => el.offsetParent !== null );

    if ( focusable.length === 0 ) return;
    const first = focusable[0];
    const last = focusable.at( -1 )!;
    if ( ke.shiftKey ) {
      if ( document.activeElement === first ) { ke.preventDefault(); last.focus(); }
    } else if ( document.activeElement === last ) {
      ke.preventDefault(); first.focus();
    }
  }
}
