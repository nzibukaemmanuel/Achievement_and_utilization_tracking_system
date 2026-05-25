import { ChangeDetectionStrategy, Component, output, signal } from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import { ModalComponent } from '@shared/components/modal/modal.component';

@Component({
  selector: 'auts-upload-project-scores-modal',
  imports: [IconComponent, ModalComponent],
  templateUrl: './upload-project-scores-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UploadProjectScoresModalComponent {
  public readonly confirmed = output<File | null>();
  public readonly cancelled = output<void>();

  protected readonly selectedFile = signal<File | null>(null);
  protected readonly isDragOver = signal(false);

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver.set(true);
  }

  protected onDragLeave(): void {
    this.isDragOver.set(false);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver.set(false);
    const file = event.dataTransfer?.files[0] ?? null;
    if (file) this.selectedFile.set(file);
  }

  protected onFileInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (file) this.selectedFile.set(file);
  }

  protected onSave(): void {
    this.confirmed.emit(this.selectedFile());
  }

  protected onCancel(): void {
    this.cancelled.emit();
  }
}
