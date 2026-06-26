import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  OnInit,
  output,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { ViewFrameworkModalStore } from '@store/view-framework-modal.store';

@Component({
  selector: 'auts-view-framework-modal',
  imports: [ButtonComponent, FormsModule],
  templateUrl: './view-framework-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [ViewFrameworkModalStore],
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'onClose()',
  },
})
export class ViewFrameworkModalComponent implements OnInit {
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  public readonly frameworkId = input.required<string>();
  public readonly isAdminOrDeliveryCoach = input<boolean>(false);
  public readonly closed = output<void>();

  protected readonly store = inject(ViewFrameworkModalStore);

  public ngOnInit(): void {
    void this.store.load(this.frameworkId(), this.isAdminOrDeliveryCoach());
  }

  protected onClose(): void {
    if (this.store.isEditing()) return;
    this.closed.emit();
  }

  protected onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node;
    const host = this.elementRef.nativeElement as HTMLElement;
    if (!host.contains(target)) return;
    const dialog = host.querySelector('dialog');
    if (dialog?.contains(target)) return;
    this.onClose();
  }
}
