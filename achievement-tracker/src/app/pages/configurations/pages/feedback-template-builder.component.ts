import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonComponent } from '@shared/ui-kit/button/button.component';
import { SpinnerComponent } from '@shared/ui-kit/spinner/spinner.component';
import {
  BreadcrumbComponent,
  BreadcrumbItem,
} from '@shared/components/breadcrumb/breadcrumb.component';
import { ConfirmDeleteModalComponent } from '@shared/components/confirm-delete-modal/confirm-delete-modal.component';
import { ModalComponent } from '@shared/ui-kit/modal/modal.component';
import { BadgeComponent } from '@shared/ui-kit/badge/badge.component';
import { QuestionEditorModalComponent } from '@pages/configurations/components/question-editor-modal/question-editor-modal.component';
import { QuestionsListComponent } from '@pages/configurations/components/questions-list/questions-list.component';
import { TemplatePreviewModalComponent } from '@pages/configurations/components/template-preview-modal/template-preview-modal.component';
import { FormTemplatesStore } from '@store/form-templates.store';
import { PUBLISH_TEMPLATE_CONFIRM_MESSAGE } from '@core/data/feedback-templates.data';
import type { QuestionInput } from '@core/types/form-template.types';

@Component({
  selector: 'auts-feedback-template-builder',
  imports: [
    ButtonComponent,
    SpinnerComponent,
    BreadcrumbComponent,
    ConfirmDeleteModalComponent,
    ModalComponent,
    BadgeComponent,
    QuestionEditorModalComponent,
    QuestionsListComponent,
    TemplatePreviewModalComponent,
  ],
  providers: [FormTemplatesStore],
  templateUrl: './feedback-template-builder.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FeedbackTemplateBuilderComponent implements OnInit {
  protected readonly store = inject(FormTemplatesStore);
  private readonly _route = inject(ActivatedRoute);
  private readonly _router = inject(Router);

  protected readonly isNew = signal(false);
  protected readonly newTitle = signal('');
  protected readonly newDescription = signal('');
  protected readonly newTitleTouched = signal(false);
  protected readonly creating = signal(false);
  protected readonly showPreview = signal(false);
  protected readonly publishConfirmMessage = PUBLISH_TEMPLATE_CONFIRM_MESSAGE;

  protected readonly newTitleError = computed(() =>
    this.newTitle().trim() ? null : 'Template title is required.',
  );

  protected readonly templateTitle = computed(() => this.store.currentTemplate()?.title ?? '');

  protected readonly pageTitle = computed(() => `${this.templateTitle()} (Edit)`);

  protected readonly breadcrumbs = computed((): BreadcrumbItem[] => [
    { label: 'Feedback Templates', routerLink: '/configurations/feedback-templates' },
    { label: this.isNew() ? 'New Feedback Template' : this.pageTitle() },
  ]);

  protected readonly structuralLocked = computed(
    () => this.store.currentTemplate()?.status !== 'DRAFT',
  );

  public ngOnInit(): void {
    if (this._route.snapshot.data['isNew']) {
      this.isNew.set(true);
      return;
    }
    const id = this._route.snapshot.paramMap.get('id');
    if (id) {
      void this.store.loadTemplate(id);
    }
  }

  protected cancelCreate(): void {
    this.newTitle.set('');
    this.newDescription.set('');
    this.newTitleTouched.set(false);
  }

  protected async createTemplate(): Promise<void> {
    this.newTitleTouched.set(true);
    if (this.newTitleError()) return;
    this.creating.set(true);
    const created = await this.store.createTemplate(
      this.newTitle().trim(),
      this.newDescription().trim() || undefined,
    );
    this.creating.set(false);
    if (created) {
      await this._router.navigate(['/configurations/feedback-templates', created.id], {
        replaceUrl: true,
      });
    }
  }

  protected onQuestionSaved(input: QuestionInput): void {
    void this.store.saveQuestion(input);
  }

  protected async createNewVersion(): Promise<void> {
    const id = this.store.currentTemplateId();
    if (!id) return;
    const created = await this.store.createVersion(id);
    if (created) {
      await this._router.navigate(['/configurations/feedback-templates', created.id], {
        replaceUrl: true,
      });
    }
  }
}
