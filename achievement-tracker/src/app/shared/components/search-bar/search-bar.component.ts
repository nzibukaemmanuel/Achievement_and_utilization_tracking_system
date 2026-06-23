import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';

@Component({
  selector: 'auts-search-bar',
  imports: [IconComponent],
  host: {
    class:
      'flex h-11 items-center gap-2.5 rounded-lg border border-brandDarkBlue-100 bg-brandGray-50 px-4 transition-colors focus-within:border-brandDarkBlue',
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
      (input)="searchChange.emit($any($event.target).value)"
      (keydown.enter)="searchSubmit.emit($any($event.target).value)"
      class="min-w-0 flex-1 bg-transparent font-inter text-sm text-brandDarkBlue placeholder:text-brandDarkBlue-300 focus:outline-none"
    />
    @if (value()) {
      <button
        type="button"
        aria-label="Clear search"
        (click)="searchChange.emit('')"
        class="shrink-0 text-brandDarkBlue transition-opacity hover:opacity-70"
      >
        <auts-icon name="x" [size]="14" aria-hidden="true" />
      </button>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchBarComponent {
  public readonly placeholder = input.required<string>();
  public readonly value = input('');
  public readonly inputId = input('');

  public readonly searchChange = output<string>();
  public readonly searchSubmit = output<string>();
}
