import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  OnDestroy,
  output,
} from '@angular/core';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import type { IconName } from '@shared/ui-kit/icon/icon.component';
import { getFocusableElements } from '@helpers/keyboard-nav.utils';

@Component({
  selector: 'auts-modal',
  imports: [ButtonComponent],
  templateUrl: './modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'onCancel()',
    '(keydown.tab)': 'onTabKey($event, false)',
    '(keydown.shift.tab)': 'onTabKey($event, true)',
  },
})
export class ModalComponent implements AfterViewInit, OnDestroy {
  private readonly _elementRef = inject(ElementRef<HTMLElement>);
  private _previouslyFocusedElement: HTMLElement | null = null;
  public readonly title = input.required<string>();
  public readonly confirmLabel = input<string>('Save');
  public readonly cancelLabel = input<string>('Cancel');
  public readonly confirmIcon = input<IconName | ''>('');
  public readonly confirmDisabled = input<boolean>(false);

  public readonly confirmed = output<void>();
  public readonly cancelled = output<void>();

  protected onConfirm(): void {
    this.confirmed.emit();
  }

  protected onCancel(): void {
    this.cancelled.emit();
  }

  protected onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node;
    const host = this._elementRef.nativeElement as HTMLElement;
    if (!host.contains(target)) return;
    const dialog = host.querySelector('dialog');
    if (dialog?.contains(target)) return;
    this.onCancel();
  }

  public ngAfterViewInit(): void {
    this._previouslyFocusedElement = document.activeElement as HTMLElement | null;
    const host = this._elementRef.nativeElement as HTMLElement;
    const focusable = getFocusableElements(host);
    (focusable[0] ?? host.querySelector<HTMLElement>('dialog'))?.focus();
  }

  public ngOnDestroy(): void {
    this._previouslyFocusedElement?.focus();
  }

  protected onTabKey(event: Event, shiftKey: boolean): void {
    const host = this._elementRef.nativeElement as HTMLElement;
    const focusable = getFocusableElements(host);
    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable.at(-1)!;
    const active = document.activeElement;

    if (shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }
}
