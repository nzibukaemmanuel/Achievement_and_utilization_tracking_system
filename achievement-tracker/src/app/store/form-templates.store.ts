import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals';
import { FormTemplateService } from '@core/services/form-templates/form-template.service';
import { QuestionService } from '@core/services/form-templates/question.service';
import { ToastService } from '@core/services/toast/toast.service';
import { buildPageNumbers } from '@helpers/pagination.utils';
import type { FormTemplate, Question, QuestionInput } from '@core/types/form-template.types';
import { FormTemplatesState } from '@core/types/store.types';

const PAGE_SIZE = 10;

export const FormTemplatesStore = signalStore(
  withState<FormTemplatesState>({
    searchQuery: '',
    selectedStatus: '',
    selectedAvailability: '',
    currentPage: 1,
    pageSize: PAGE_SIZE,
    currentTemplateId: null,
    currentTemplate: null,
    detailLoading: false,
    openMenuId: null,
    pendingDeleteTemplateId: null,
    questionModalOpen: false,
    editingQuestionId: null,
    pendingDeleteQuestionId: null,
    previewingTemplateId: null,
    pendingPublishTemplateId: null,
    pendingActivateTemplateId: null,
  }),
  withComputed((store) => {
    const service = inject(FormTemplateService);

    const totalPages = computed(() => Math.max(1, service.tableMeta().totalPages));

    return {
      templates: computed(() => service.templates()),
      loading: computed(() => service.tableLoading()),
      hasTemplates: computed(() => service.tableRows().length > 0),
      activeTemplate: computed(() => service.templates().find((t) => t.isActive) ?? null),
      paginatedTemplates: computed(() => service.tableRows()),
      totalPages,
      totalElements: computed(() => service.tableMeta().totalElements),
      pageRangeEnd: computed(() =>
        Math.min(store.currentPage() * store.pageSize(), service.tableMeta().totalElements),
      ),
      pageNumbers: computed(() => buildPageNumbers(totalPages(), store.currentPage())),
      canPublish: computed(
        () =>
          store.currentTemplate()?.status === 'DRAFT' &&
          (store.currentTemplate()?.questions.length ?? 0) > 0,
      ),
      sortedQuestions: computed(() =>
        [...(store.currentTemplate()?.questions ?? [])].sort((a, b) => a.position - b.position),
      ),
      editingQuestion: computed<Question | null>(() => {
        const id = store.editingQuestionId();
        if (!id) return null;
        return store.currentTemplate()?.questions.find((q) => q.id === id) ?? null;
      }),
    };
  }),
  withMethods((store) => {
    const templateService = inject(FormTemplateService);
    const questionService = inject(QuestionService);
    const toast = inject(ToastService);

    function loadTable(): Promise<void> {
      return templateService.loadTablePage({
        page: store.currentPage(),
        pageSize: store.pageSize(),
        title: store.searchQuery() || undefined,
        status: store.selectedStatus() || undefined,
        isActive:
          store.selectedAvailability() === ''
            ? undefined
            : store.selectedAvailability() === 'ACTIVE',
      });
    }

    async function refreshCurrentTemplate(): Promise<void> {
      const id = store.currentTemplateId();
      if (!id) return;
      const template = await templateService.getById(id);
      patchState(store, { currentTemplate: template });
    }

    async function deleteTemplateById(id: string): Promise<void> {
      try {
        await templateService.delete(id);
        if (store.currentTemplateId() === id) {
          patchState(store, { currentTemplateId: null, currentTemplate: null });
        }
        toast.success('Form template deleted successfully');
        void loadTable();
      } catch {
        toast.error('Failed to delete form template.');
      }
    }

    async function addQuestionToCurrentTemplate(input: QuestionInput): Promise<void> {
      const formTemplateId = store.currentTemplateId();
      if (!formTemplateId) return;
      try {
        await questionService.add(formTemplateId, input);
        await refreshCurrentTemplate();
      } catch {
        toast.error('Failed to add question.');
      }
    }

    async function updateQuestionById(
      questionId: string,
      input: Partial<QuestionInput>,
    ): Promise<void> {
      try {
        await questionService.update(questionId, input);
        await refreshCurrentTemplate();
      } catch {
        toast.error('Failed to update question.');
      }
    }

    async function deleteQuestionById(questionId: string): Promise<void> {
      try {
        await questionService.delete(questionId);
        await refreshCurrentTemplate();
      } catch {
        toast.error('Failed to delete question.');
      }
    }

    async function reorderQuestionIds(orderedQuestionIds: string[]): Promise<void> {
      const formTemplateId = store.currentTemplateId();
      const template = store.currentTemplate();
      if (!formTemplateId || !template) return;

      const previousQuestions = template.questions;
      const questionsById = new Map(previousQuestions.map((q) => [q.id, q]));
      const reorderedQuestions = orderedQuestionIds
        .map((id, index) => {
          const question = questionsById.get(id);
          return question ? { ...question, position: index } : null;
        })
        .filter((q): q is Question => q !== null);

      patchState(store, { currentTemplate: { ...template, questions: reorderedQuestions } });

      try {
        await questionService.reorder(formTemplateId, orderedQuestionIds);
      } catch {
        patchState(store, { currentTemplate: { ...template, questions: previousQuestions } });
        toast.error('Failed to reorder questions.');
      }
    }

    async function loadTemplateById(id: string): Promise<void> {
      patchState(store, { currentTemplateId: id, detailLoading: true });
      try {
        const template = await templateService.getById(id);
        patchState(store, { currentTemplate: template });
      } catch {
        toast.error('Failed to load form template.');
      } finally {
        patchState(store, { detailLoading: false });
      }
    }

    async function publishTemplateById(id: string): Promise<void> {
      try {
        const published = await templateService.publish(id);
        if (store.currentTemplateId() === id) {
          patchState(store, { currentTemplate: published });
        }
        toast.success('Form template published');
        void loadTable();
      } catch {
        toast.error('Failed to publish form template.');
      }
    }

    async function activateTemplateById(id: string): Promise<void> {
      try {
        const activated = await templateService.activate(id);
        if (store.currentTemplateId() === id) {
          patchState(store, { currentTemplate: activated });
        }
        toast.success('Form template activated');
        void loadTable();
      } catch {
        toast.error('Failed to activate form template.');
      }
    }

    async function deactivateTemplateById(id: string): Promise<void> {
      try {
        const deactivated = await templateService.deactivate(id);
        if (store.currentTemplateId() === id) {
          patchState(store, { currentTemplate: deactivated });
        }
        toast.success('Form template deactivated');
        void loadTable();
      } catch {
        toast.error('Failed to deactivate form template.');
      }
    }

    return {
      loadTable,
      async search(value: string): Promise<void> {
        patchState(store, { searchQuery: value, currentPage: 1 });
        await loadTable();
      },
      async filterByStatus(value: FormTemplatesState['selectedStatus']): Promise<void> {
        patchState(store, { selectedStatus: value, currentPage: 1 });
        await loadTable();
      },
      async filterByAvailability(value: FormTemplatesState['selectedAvailability']): Promise<void> {
        patchState(store, { selectedAvailability: value, currentPage: 1 });
        await loadTable();
      },
      async goToPage(n: number): Promise<void> {
        patchState(store, { currentPage: n });
        await loadTable();
      },
      async nextPage(): Promise<void> {
        const next = Math.min(store.currentPage() + 1, store.totalPages());
        if (next === store.currentPage()) return;
        patchState(store, { currentPage: next });
        await loadTable();
      },
      async prevPage(): Promise<void> {
        const prev = Math.max(store.currentPage() - 1, 1);
        if (prev === store.currentPage()) return;
        patchState(store, { currentPage: prev });
        await loadTable();
      },
      async setPageSize(size: number): Promise<void> {
        patchState(store, { pageSize: size, currentPage: 1 });
        await loadTable();
      },
      async openPreview(id: string): Promise<void> {
        patchState(store, { previewingTemplateId: id });
        await loadTemplateById(id);
      },
      closePreview(): void {
        patchState(store, { previewingTemplateId: null });
      },
      loadTemplate: loadTemplateById,
      clearCurrentTemplate(): void {
        patchState(store, { currentTemplateId: null, currentTemplate: null });
      },
      async createTemplate(title: string, description?: string): Promise<FormTemplate | null> {
        try {
          const created = await templateService.create(title, description);
          toast.success('Form template created successfully');
          void loadTable();
          return created;
        } catch {
          toast.error('Failed to create form template.');
          return null;
        }
      },
      async updateTemplate(id: string, title?: string, description?: string): Promise<void> {
        try {
          const updated = await templateService.update(id, title, description);
          if (store.currentTemplateId() === id) {
            patchState(store, { currentTemplate: updated });
          }
          toast.success('Form template updated successfully');
        } catch {
          toast.error('Failed to update form template.');
        }
      },
      publishTemplate: publishTemplateById,
      openPublishConfirm(id: string): void {
        patchState(store, { pendingPublishTemplateId: id });
      },
      cancelPublishConfirm(): void {
        patchState(store, { pendingPublishTemplateId: null });
      },
      async confirmPublish(): Promise<void> {
        const id = store.pendingPublishTemplateId();
        patchState(store, { pendingPublishTemplateId: null });
        if (!id) return;
        await publishTemplateById(id);
      },
      activateTemplate: activateTemplateById,
      openActivateConfirm(id: string): void {
        patchState(store, { pendingActivateTemplateId: id });
      },
      cancelActivateConfirm(): void {
        patchState(store, { pendingActivateTemplateId: null });
      },
      async confirmActivate(): Promise<void> {
        const id = store.pendingActivateTemplateId();
        patchState(store, { pendingActivateTemplateId: null });
        if (!id) return;
        await activateTemplateById(id);
      },
      deactivateTemplate: deactivateTemplateById,
      async createVersion(id: string): Promise<FormTemplate | null> {
        try {
          const created = await templateService.createVersion(id);
          toast.success('New form template version created');
          return created;
        } catch {
          toast.error('Failed to create a new form template version.');
          return null;
        }
      },
      deleteTemplate: deleteTemplateById,
      addQuestion: addQuestionToCurrentTemplate,
      updateQuestion: updateQuestionById,
      deleteQuestion: deleteQuestionById,
      reorderQuestions: reorderQuestionIds,
      toggleMenu(id: string): void {
        patchState(store, (s) => ({ openMenuId: s.openMenuId === id ? null : id }));
      },
      closeMenu(): void {
        patchState(store, { openMenuId: null });
      },
      openDeleteTemplateConfirm(id: string): void {
        patchState(store, { pendingDeleteTemplateId: id });
      },
      cancelDeleteTemplate(): void {
        patchState(store, { pendingDeleteTemplateId: null });
      },
      async confirmDeleteTemplate(): Promise<void> {
        const id = store.pendingDeleteTemplateId();
        patchState(store, { pendingDeleteTemplateId: null });
        if (!id) return;
        await deleteTemplateById(id);
      },
      openAddQuestionModal(): void {
        patchState(store, { questionModalOpen: true, editingQuestionId: null });
      },
      openEditQuestionModal(questionId: string): void {
        patchState(store, { questionModalOpen: true, editingQuestionId: questionId });
      },
      closeQuestionModal(): void {
        patchState(store, { questionModalOpen: false, editingQuestionId: null });
      },
      async saveQuestion(input: QuestionInput): Promise<void> {
        const editingId = store.editingQuestionId();
        if (editingId) {
          await updateQuestionById(editingId, {
            label: input.label,
            helpText: input.helpText,
            required: input.required,
            config: input.config,
          });
        } else {
          await addQuestionToCurrentTemplate(input);
        }
        patchState(store, { questionModalOpen: false, editingQuestionId: null });
      },
      openDeleteQuestionConfirm(questionId: string): void {
        patchState(store, { pendingDeleteQuestionId: questionId });
      },
      cancelDeleteQuestion(): void {
        patchState(store, { pendingDeleteQuestionId: null });
      },
      async confirmDeleteQuestion(): Promise<void> {
        const id = store.pendingDeleteQuestionId();
        patchState(store, { pendingDeleteQuestionId: null });
        if (!id) return;
        await deleteQuestionById(id);
      },
    };
  }),
  withHooks({
    onInit(store) {
      void store.loadTable();
    },
  }),
);
