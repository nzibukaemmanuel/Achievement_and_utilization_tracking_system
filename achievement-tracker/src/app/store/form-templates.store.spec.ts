import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { FormTemplatesStore } from './form-templates.store';
import { FormTemplateService } from '@core/services/form-templates/form-template.service';
import { QuestionService } from '@core/services/form-templates/question.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { FormTemplate, Question } from '@core/types/form-template.types';

const makeQuestion = (overrides: Partial<Question> = {}): Question => ({
  id: 'q-1',
  type: 'SHORT_TEXT',
  label: 'How was it?',
  helpText: null,
  required: true,
  position: 1,
  config: null,
  isSatisfactionQuestion: false,
  ...overrides,
});

const makeTemplate = (overrides: Partial<FormTemplate> = {}): FormTemplate => ({
  id: 'ft-1',
  lineageId: 'ft-1',
  parentVersionId: null,
  title: 'End of PI Survey',
  description: null,
  status: 'DRAFT',
  version: 1,
  isActive: false,
  createdBy: 'Admin',
  questions: [],
  createdAt: '1 Jan 2025',
  ...overrides,
});

describe('FormTemplatesStore', () => {
  let store: InstanceType<typeof FormTemplatesStore>;
  let mockTemplateService: {
    templates: ReturnType<typeof signal<FormTemplate[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
    getById: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    publish: ReturnType<typeof vi.fn>;
    createVersion: ReturnType<typeof vi.fn>;
    activate: ReturnType<typeof vi.fn>;
    deactivate: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };
  let mockQuestionService: {
    add: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
    reorder: ReturnType<typeof vi.fn>;
  };
  let mockToast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockTemplateService = {
      templates: signal<FormTemplate[]>([]),
      loading: signal(false),
      load: vi.fn(),
      getById: vi.fn().mockResolvedValue(makeTemplate()),
      create: vi.fn().mockResolvedValue(makeTemplate()),
      update: vi.fn().mockResolvedValue(makeTemplate()),
      publish: vi.fn().mockResolvedValue(makeTemplate({ status: 'PUBLISHED' })),
      createVersion: vi.fn().mockResolvedValue(makeTemplate({ version: 2 })),
      activate: vi.fn().mockResolvedValue(makeTemplate({ status: 'PUBLISHED', isActive: true })),
      deactivate: vi.fn().mockResolvedValue(makeTemplate({ status: 'PUBLISHED', isActive: false })),
      delete: vi.fn().mockResolvedValue(undefined),
    };
    mockQuestionService = {
      add: vi.fn().mockResolvedValue(makeQuestion()),
      update: vi.fn().mockResolvedValue(makeQuestion()),
      delete: vi.fn().mockResolvedValue(undefined),
      reorder: vi.fn().mockResolvedValue([]),
    };
    mockToast = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        FormTemplatesStore,
        { provide: FormTemplateService, useValue: mockTemplateService },
        { provide: QuestionService, useValue: mockQuestionService },
        { provide: ToastService, useValue: mockToast },
      ],
    });
    store = TestBed.inject(FormTemplatesStore);
  });

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  // ── search / filterByStatus / pagination ─────────────────────────────────

  it('search updates searchQuery and resets currentPage', () => {
    store.goToPage(3);
    store.search('pi survey');
    expect(store.searchQuery()).toBe('pi survey');
    expect(store.currentPage()).toBe(1);
  });

  it('filteredTemplates filters by title and status', () => {
    mockTemplateService.templates.set([
      makeTemplate({ id: 'ft-1', title: 'End of PI Survey', status: 'DRAFT' }),
      makeTemplate({ id: 'ft-2', title: 'Client Feedback', status: 'PUBLISHED' }),
    ]);
    store.filterByStatus('PUBLISHED');
    expect(store.filteredTemplates()).toHaveLength(1);
    expect(store.filteredTemplates()[0].id).toBe('ft-2');
  });

  it('filterByAvailability updates selectedAvailability, resets currentPage, and reloads with isActive: true', () => {
    store.goToPage(3);
    store.filterByAvailability('ACTIVE');
    expect(store.selectedAvailability()).toBe('ACTIVE');
    expect(store.currentPage()).toBe(1);
    expect(mockTemplateService.load).toHaveBeenCalledWith({ isActive: true });
  });

  it('filterByAvailability reloads with isActive: false for INACTIVE', () => {
    store.filterByAvailability('INACTIVE');
    expect(mockTemplateService.load).toHaveBeenCalledWith({ isActive: false });
  });

  it('filterByAvailability reloads with isActive: undefined when cleared', () => {
    store.filterByAvailability('');
    expect(mockTemplateService.load).toHaveBeenCalledWith({ isActive: undefined });
  });

  it('totalPages accounts for filtering', () => {
    const many = Array.from({ length: 11 }, (_, i) => makeTemplate({ id: `ft-${i}` }));
    mockTemplateService.templates.set(many);
    expect(store.totalPages()).toBe(2);
  });

  // ── canPublish / sortedQuestions / editingQuestion ───────────────────────

  it('canPublish is false with no current template', () => {
    expect(store.canPublish()).toBe(false);
  });

  it('sortedQuestions orders by position', async () => {
    mockTemplateService.getById.mockResolvedValue(
      makeTemplate({
        questions: [
          makeQuestion({ id: 'q-2', position: 2 }),
          makeQuestion({ id: 'q-1', position: 1 }),
        ],
      }),
    );
    await store.loadTemplate('ft-1');
    expect(store.sortedQuestions().map((q) => q.id)).toEqual(['q-1', 'q-2']);
  });

  it('editingQuestion returns null when editingQuestionId is null', () => {
    expect(store.editingQuestion()).toBeNull();
  });

  it('editingQuestion resolves the matching question from the current template', async () => {
    mockTemplateService.getById.mockResolvedValue(
      makeTemplate({ questions: [makeQuestion({ id: 'q-1' })] }),
    );
    await store.loadTemplate('ft-1');
    store.openEditQuestionModal('q-1');
    expect(store.editingQuestion()?.id).toBe('q-1');
  });

  // ── loadTemplate ──────────────────────────────────────────────────────────

  it('loadTemplate sets currentTemplate on success', async () => {
    const template = makeTemplate({ id: 'ft-9' });
    mockTemplateService.getById.mockResolvedValue(template);
    await store.loadTemplate('ft-9');
    expect(store.currentTemplate()).toEqual(template);
    expect(store.detailLoading()).toBe(false);
  });

  it('loadTemplate shows an error toast on failure', async () => {
    mockTemplateService.getById.mockRejectedValue(new Error('boom'));
    await store.loadTemplate('ft-9');
    expect(mockToast.error).toHaveBeenCalledWith('Failed to load form template.');
  });

  // ── createTemplate ────────────────────────────────────────────────────────

  it('createTemplate returns the created template on success', async () => {
    const created = makeTemplate({ id: 'ft-new' });
    mockTemplateService.create.mockResolvedValue(created);
    const result = await store.createTemplate('New Template');
    expect(result).toEqual(created);
    expect(mockToast.success).toHaveBeenCalled();
  });

  it('createTemplate returns null and toasts an error on failure', async () => {
    mockTemplateService.create.mockRejectedValue(new Error('boom'));
    const result = await store.createTemplate('New Template');
    expect(result).toBeNull();
    expect(mockToast.error).toHaveBeenCalled();
  });

  // ── publish confirm flow ───────────────────────────────────────────────────

  it('openPublishConfirm sets pendingPublishTemplateId', () => {
    store.openPublishConfirm('ft-1');
    expect(store.pendingPublishTemplateId()).toBe('ft-1');
  });

  it('cancelPublishConfirm clears pendingPublishTemplateId', () => {
    store.openPublishConfirm('ft-1');
    store.cancelPublishConfirm();
    expect(store.pendingPublishTemplateId()).toBeNull();
  });

  it('confirmPublish calls service.publish with the pending id and clears it', async () => {
    store.openPublishConfirm('ft-1');
    await store.confirmPublish();
    expect(mockTemplateService.publish).toHaveBeenCalledWith('ft-1');
    expect(store.pendingPublishTemplateId()).toBeNull();
  });

  it('confirmPublish does nothing when nothing is pending', async () => {
    await store.confirmPublish();
    expect(mockTemplateService.publish).not.toHaveBeenCalled();
  });

  it('publishTemplate shows a success toast and updates currentTemplate when it matches', async () => {
    await store.loadTemplate('ft-1');
    const published = makeTemplate({ id: 'ft-1', status: 'PUBLISHED' });
    mockTemplateService.publish.mockResolvedValue(published);
    await store.publishTemplate('ft-1');
    expect(store.currentTemplate()).toEqual(published);
    expect(mockToast.success).toHaveBeenCalledWith('Form template published');
  });

  // ── activeTemplate ─────────────────────────────────────────────────────────

  it('activeTemplate returns null when no template is active', () => {
    mockTemplateService.templates.set([makeTemplate({ id: 'ft-1', isActive: false })]);
    expect(store.activeTemplate()).toBeNull();
  });

  it('activeTemplate returns the template with isActive true', () => {
    mockTemplateService.templates.set([
      makeTemplate({ id: 'ft-1', isActive: false }),
      makeTemplate({ id: 'ft-2', isActive: true }),
    ]);
    expect(store.activeTemplate()?.id).toBe('ft-2');
  });

  // ── activate confirm flow ──────────────────────────────────────────────────

  it('openActivateConfirm sets pendingActivateTemplateId', () => {
    store.openActivateConfirm('ft-1');
    expect(store.pendingActivateTemplateId()).toBe('ft-1');
  });

  it('cancelActivateConfirm clears pendingActivateTemplateId', () => {
    store.openActivateConfirm('ft-1');
    store.cancelActivateConfirm();
    expect(store.pendingActivateTemplateId()).toBeNull();
  });

  it('confirmActivate calls service.activate with the pending id and clears it', async () => {
    store.openActivateConfirm('ft-1');
    await store.confirmActivate();
    expect(mockTemplateService.activate).toHaveBeenCalledWith('ft-1');
    expect(store.pendingActivateTemplateId()).toBeNull();
  });

  it('confirmActivate does nothing when nothing is pending', async () => {
    await store.confirmActivate();
    expect(mockTemplateService.activate).not.toHaveBeenCalled();
  });

  it('activateTemplate shows a success toast and updates currentTemplate when it matches', async () => {
    await store.loadTemplate('ft-1');
    const activated = makeTemplate({ id: 'ft-1', status: 'PUBLISHED', isActive: true });
    mockTemplateService.activate.mockResolvedValue(activated);
    await store.activateTemplate('ft-1');
    expect(store.currentTemplate()).toEqual(activated);
    expect(mockToast.success).toHaveBeenCalledWith('Form template activated');
  });

  it('deactivateTemplate shows a success toast and updates currentTemplate when it matches', async () => {
    await store.loadTemplate('ft-1');
    const deactivated = makeTemplate({ id: 'ft-1', status: 'PUBLISHED', isActive: false });
    mockTemplateService.deactivate.mockResolvedValue(deactivated);
    await store.deactivateTemplate('ft-1');
    expect(store.currentTemplate()).toEqual(deactivated);
    expect(mockToast.success).toHaveBeenCalledWith('Form template deactivated');
  });

  // ── createVersion ─────────────────────────────────────────────────────────

  it('createVersion returns the created version on success', async () => {
    const version = makeTemplate({ id: 'ft-2', version: 2 });
    mockTemplateService.createVersion.mockResolvedValue(version);
    const result = await store.createVersion('ft-1');
    expect(result).toEqual(version);
    expect(mockToast.success).toHaveBeenCalled();
  });

  it('createVersion returns null and toasts an error on failure', async () => {
    mockTemplateService.createVersion.mockRejectedValue(new Error('boom'));
    const result = await store.createVersion('ft-1');
    expect(result).toBeNull();
    expect(mockToast.error).toHaveBeenCalled();
  });

  // ── delete-template confirm flow ──────────────────────────────────────────

  it('openDeleteTemplateConfirm sets pendingDeleteTemplateId', () => {
    store.openDeleteTemplateConfirm('ft-1');
    expect(store.pendingDeleteTemplateId()).toBe('ft-1');
  });

  it('confirmDeleteTemplate calls service.delete with the pending id and clears it', async () => {
    store.openDeleteTemplateConfirm('ft-1');
    await store.confirmDeleteTemplate();
    expect(mockTemplateService.delete).toHaveBeenCalledWith('ft-1');
    expect(store.pendingDeleteTemplateId()).toBeNull();
  });

  it('confirmDeleteTemplate does nothing when nothing is pending', async () => {
    await store.confirmDeleteTemplate();
    expect(mockTemplateService.delete).not.toHaveBeenCalled();
  });

  // ── preview ────────────────────────────────────────────────────────────────

  it('openPreview sets previewingTemplateId and loads the template', async () => {
    const template = makeTemplate({ id: 'ft-1', questions: [makeQuestion()] });
    mockTemplateService.getById.mockResolvedValue(template);
    await store.openPreview('ft-1');
    expect(store.previewingTemplateId()).toBe('ft-1');
    expect(store.currentTemplate()).toEqual(template);
  });

  it('closePreview clears previewingTemplateId', async () => {
    await store.openPreview('ft-1');
    store.closePreview();
    expect(store.previewingTemplateId()).toBeNull();
  });

  // ── question modal state ──────────────────────────────────────────────────

  it('openAddQuestionModal opens the modal with no editingQuestionId', () => {
    store.openEditQuestionModal('q-1');
    store.openAddQuestionModal();
    expect(store.questionModalOpen()).toBe(true);
    expect(store.editingQuestionId()).toBeNull();
  });

  it('openEditQuestionModal opens the modal for the given question', () => {
    store.openEditQuestionModal('q-1');
    expect(store.questionModalOpen()).toBe(true);
    expect(store.editingQuestionId()).toBe('q-1');
  });

  it('closeQuestionModal resets modal state', () => {
    store.openEditQuestionModal('q-1');
    store.closeQuestionModal();
    expect(store.questionModalOpen()).toBe(false);
    expect(store.editingQuestionId()).toBeNull();
  });

  // ── saveQuestion ───────────────────────────────────────────────────────────

  it('saveQuestion calls questionService.add when not editing', async () => {
    await store.loadTemplate('ft-1');
    await store.saveQuestion({ type: 'SHORT_TEXT', label: 'New question', required: true });
    expect(mockQuestionService.add).toHaveBeenCalledWith('ft-1', {
      type: 'SHORT_TEXT',
      label: 'New question',
      required: true,
    });
    expect(mockQuestionService.update).not.toHaveBeenCalled();
  });

  it('saveQuestion calls questionService.update without a type field when editing', async () => {
    await store.loadTemplate('ft-1');
    store.openEditQuestionModal('q-1');
    await store.saveQuestion({ type: 'SHORT_TEXT', label: 'Edited label', required: true });
    expect(mockQuestionService.update).toHaveBeenCalledWith('q-1', {
      label: 'Edited label',
      helpText: undefined,
      required: true,
      config: undefined,
    });
    expect(mockQuestionService.add).not.toHaveBeenCalled();
  });

  it('saveQuestion closes the modal afterwards', async () => {
    await store.loadTemplate('ft-1');
    store.openAddQuestionModal();
    await store.saveQuestion({ type: 'SHORT_TEXT', label: 'New question' });
    expect(store.questionModalOpen()).toBe(false);
  });

  // ── delete-question confirm flow ──────────────────────────────────────────

  it('confirmDeleteQuestion calls questionService.delete with the pending id', async () => {
    await store.loadTemplate('ft-1');
    store.openDeleteQuestionConfirm('q-1');
    await store.confirmDeleteQuestion();
    expect(mockQuestionService.delete).toHaveBeenCalledWith('q-1');
    expect(store.pendingDeleteQuestionId()).toBeNull();
  });

  it('reorderQuestions calls questionService.reorder with the given order and refreshes', async () => {
    mockTemplateService.getById.mockResolvedValue(
      makeTemplate({
        questions: [
          makeQuestion({ id: 'q-1', position: 1 }),
          makeQuestion({ id: 'q-2', position: 2 }),
        ],
      }),
    );
    await store.loadTemplate('ft-1');
    await store.reorderQuestions(['q-2', 'q-1']);
    expect(mockQuestionService.reorder).toHaveBeenCalledWith('ft-1', ['q-2', 'q-1']);
    expect(mockTemplateService.getById).toHaveBeenCalledTimes(2);
  });

  it('reorderQuestions shows an error toast when the reorder request fails', async () => {
    mockTemplateService.getById.mockResolvedValue(makeTemplate());
    mockQuestionService.reorder.mockRejectedValueOnce(new Error('failed'));
    await store.loadTemplate('ft-1');
    await store.reorderQuestions(['q-1']);
    expect(mockToast.error).toHaveBeenCalledWith('Failed to reorder questions.');
  });

  // ── toggleMenu / closeMenu ─────────────────────────────────────────────────

  it('toggleMenu opens and closes by id', () => {
    store.toggleMenu('ft-1');
    expect(store.openMenuId()).toBe('ft-1');
    store.toggleMenu('ft-1');
    expect(store.openMenuId()).toBeNull();
  });
});
