import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type IconName =
  | 'monitor'
  | 'calculator'
  | 'settings-2'
  | 'chevron-left'
  | 'chevron-right'
  | 'chevron-down'
  | 'x'
  | 'menu'
  | 'hammer'
  | 'ellipsis-vertical'
  | 'check'
  | 'columns-2'
  | 'search'
  | 'download'
  | 'plus'
  | 'trash-2'
  | 'copy'
  | 'blocks'
  | 'info'
  | 'log-out'
  | 'refresh-cw'
  | 'calendar'
  | 'calendar-days'
  | 'clock'
  | 'user'
  | 'folder'
  | 'layout-grid'
  | 'square-arrow-up-right'
  | 'replace'
  | 'save'
  | 'arrow-right'
  | 'upload'
  | 'theme'
  | 'chart-no-axes-column-increasing'
  | 'pencil'
  | 'sun'
  | 'moon'
  | 'link'
  | 'bar-chart-3'
  | 'folders'
  | 'users'
  | 'lock'
  | 'file-search'
  | 'grip-vertical'
  | 'bonus-period';

@Component({
  selector: 'auts-icon',
  styles: [':host { display: inline-flex; vertical-align: middle; }'],
  template: `
    <span
      [style.display]="'inline-flex'"
      [style.align-items]="'center'"
      [style.justify-content]="'center'"
      [style.line-height]="'0'"
      [style.width.px]="size()"
      [style.height.px]="size()"
      [style.-webkit-mask-image]="maskUrl()"
      [style.mask-image]="maskUrl()"
      [style.-webkit-mask-size]="'contain'"
      [style.mask-size]="'contain'"
      [style.-webkit-mask-repeat]="'no-repeat'"
      [style.mask-repeat]="'no-repeat'"
      [style.-webkit-mask-position]="'center'"
      [style.mask-position]="'center'"
      [style.background-color]="'currentColor'"
      aria-hidden="true"
    ></span>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IconComponent {
  public readonly name = input.required<IconName>();
  public readonly size = input<number>(24);

  protected readonly maskUrl = computed(() => `url(icons/${this.name()}.svg)`);
}
