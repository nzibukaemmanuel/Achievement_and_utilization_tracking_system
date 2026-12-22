import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  computed,
  OnInit,
  output,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { PaginationComponent } from '@shared/ui-kit/pagination/pagination.component';
import { usePagination } from '@helpers/pagination.utils';
import { ViewFrameworkModalStore } from '@store/view-framework-modal.store';

@Component({
  selector: 'auts-view-framework-modal',
  imports: [ButtonComponent, FormsModule, PaginationComponent],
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
  public readonly canModifyFramework = input<boolean>(false);
  /**
   * 'full' (default) is the Configurations view: usage line, Edit and a two-button footer.
   * 'details' is the read-only view: status badge next to the name and a single Close button.
   */
  public readonly layout = input<'full' | 'details'>('full');
  public readonly closed = output<void>();

  protected readonly store = inject(ViewFrameworkModalStore);
  /** The PIs using the framework, paged so the user chooses how many to see at a time. */
  protected readonly usedBy = usePagination(computed(() => [...(this.store.piCodes() ?? [])]));

  public ngOnInit(): void {
    void this.store.load(this.frameworkId(), this.canModifyFramework());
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
