import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  OnInit,
  output,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';

const SEARCH_DEBOUNCE_MS = 300;

@Component({
  selector: 'auts-search-bar',
  imports: [IconComponent],
  host: {
    '[class]': 'hostClasses',
  },
  template: `
    <auts-icon
      name="search"
      [size]="16"
      aria-hidden="true"
      class="shrink-0 text-brandDarkBlue-300"
    />
    <input
      [id]="inputId()"
      type="text"
      [placeholder]="placeholder()"
      [value]="value()"
      (input)="onInput($any($event.target).value)"
      class="min-w-0 flex-1 bg-transparent font-inter text-sm text-brandDarkBlue placeholder:text-brandDarkBlue-300 focus:outline-none"
    />
    @if (value()) {
      <button
        type="button"
        aria-label="Clear search"
        (click)="onClear()"
        class="shrink-0 text-brandDarkBlue transition-opacity hover:opacity-70"
      >
        <auts-icon name="x" [size]="14" aria-hidden="true" />
      </button>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchBarComponent implements OnInit {
  public readonly placeholder = input.required<string>();
  public readonly value = input('');
  public readonly inputId = input('');
  /** 'sm' matches the 37px-tall search field used inside dropdown panels. */
  public readonly size = input<'default' | 'sm'>('default');

  public readonly searchChange = output<string>();

  private readonly destroyRef = inject(DestroyRef);
  private readonly input$ = new Subject<string>();

  protected get hostClasses(): string {
    const height = this.size() === 'sm' ? 'h-9.25' : 'h-11';
    return `flex ${height} items-center gap-2.5 rounded-lg border border-brandDarkBlue-100 bg-brandGray-50 px-4 transition-colors focus-within:border-brandDarkBlue`;
  }

  public ngOnInit(): void {
    this.input$
      .pipe(debounceTime(SEARCH_DEBOUNCE_MS), takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => this.searchChange.emit(value));
  }

  protected onInput(value: string): void {
    this.input$.next(value);
  }

  protected onClear(): void {
    this.input$.next('');
    this.searchChange.emit('');
  }
}
