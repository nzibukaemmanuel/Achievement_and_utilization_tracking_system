import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'auts-dropdown-menu',
  templateUrl: './dropdown-menu.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DropdownMenuComponent {
  public readonly options = input.required<readonly string[]>();
  public readonly top = input.required<number>();
  public readonly left = input.required<number>();

  public readonly selected = output<string>();
}
