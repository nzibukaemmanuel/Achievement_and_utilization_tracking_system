import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { FeedbackTemplatesPageComponent } from './feedback-templates-page.component';
import { FormTemplateService } from '@core/services/form-templates/form-template.service';
import { QuestionService } from '@core/services/form-templates/question.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { FormTemplate } from '@core/types/form-template.types';

const makeTemplate = (overrides: Partial<FormTemplate> = {}): FormTemplate => ({
  id: 't-1',
  lineageId: 't-1',
  parentVersionId: null,
  title: 'End of PI Survey',
  description: null,
  status: 'DRAFT',
  version: 1,
  isActive: false,
  createdBy: 'Admin',
  questions: [],
  createdAt: '',
  ...overrides,
});

describe('FeedbackTemplatesPageComponent', () => {
  let mockTemplateService: {
    templates: ReturnType<typeof signal<FormTemplate[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    tableRows: ReturnType<typeof signal<FormTemplate[]>>;
    tableMeta: ReturnType<
      typeof signal<{ totalElements: number; totalPages: number; currentPage: number }>
    >;
    tableLoading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
    loadTablePage: ReturnType<typeof vi.fn>;
    loadIfNeeded: ReturnType<typeof vi.fn>;
  };

  const setup = async (templates: FormTemplate[] = []) => {
    mockTemplateService = {
      templates: signal(templates),
      loading: signal(false),
      tableRows: signal(templates),
      tableMeta: signal({ totalElements: templates.length, totalPages: 1, currentPage: 0 }),
      tableLoading: signal(false),
      load: vi.fn(),
      loadTablePage: vi.fn().mockResolvedValue(undefined),
      loadIfNeeded: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [FeedbackTemplatesPageComponent],
      providers: [
        provideRouter([]),
        { provide: FormTemplateService, useValue: mockTemplateService },
        { provide: QuestionService, useValue: {} },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(FeedbackTemplatesPageComponent);
    fixture.detectChanges();
    return fixture;
  };

  afterEach(() => vi.clearAllMocks());

  it('creates', async () => {
    const fixture = await setup();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('loads templates on init', async () => {
    await setup();
    expect(mockTemplateService.loadIfNeeded).toHaveBeenCalledOnce();
  });

  describe('rowActions', () => {
    it('hides View Responses for a DRAFT template (no responses exist yet)', async () => {
      const fixture = await setup();
      const draft = makeTemplate({ status: 'DRAFT' });
      const action = fixture.componentInstance['rowActions']().find(
        (a) => a.label === 'View Responses',
      );
      expect(action?.show?.(draft)).toBe(false);
    });

    it('shows View Responses for a PUBLISHED template', async () => {
      const fixture = await setup();
      const published = makeTemplate({ status: 'PUBLISHED' });
      const action = fixture.componentInstance['rowActions']().find(
        (a) => a.label === 'View Responses',
      );
      expect(action?.show?.(published)).toBe(true);
    });

    it('still shows Publish and Delete for a DRAFT template', async () => {
      const fixture = await setup();
      const draft = makeTemplate({ status: 'DRAFT' });
      const actions = fixture.componentInstance['rowActions']();
      expect(actions.find((a) => a.label === 'Publish')?.show?.(draft)).toBe(true);
      expect(actions.find((a) => a.label === 'Delete')?.show?.(draft)).toBe(true);
    });
  });
});
