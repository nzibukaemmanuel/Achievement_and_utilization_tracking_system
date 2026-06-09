import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { IconComponent } from '@shared/ui-kit/icon/icon.component';
import { ModalComponent } from '@shared/ui-kit/modal/modal.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import { TableComponent } from '@shared/ui-kit/table/table.component';
import { PiUploadPreviewStore } from '@store/pi-upload-preview.store';

@Component({
  selector: 'auts-pi-upload-preview-page',
  imports: [
    BreadcrumbComponent,
    ButtonComponent,
    IconComponent,
    ModalComponent,
    SpinnerComponent,
    TableComponent,
    DatePipe,
  ],
  providers: [PiUploadPreviewStore],
  templateUrl: './pi-upload-preview-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PiUploadPreviewPageComponent {
  protected readonly store = inject(PiUploadPreviewStore);
}
