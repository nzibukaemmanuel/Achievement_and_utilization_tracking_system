import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { SendSurveyModalComponent } from './send-survey-modal.component';
import { FormTemplateService } from '@core/services/form-templates/form-template.service';
import { StakeholdersService } from '@core/services/resources/stakeholders.service';
import { ToastService } from '@core/services/toast/toast.service';
import type { FormTemplate } from '@core/types/form-template.types';
import type { Stakeholder } from '@core/types/stakeholder.types';
import type { PiProject } from '@core/types/project.types';

const makeTemplate = (overrides: Partial<FormTemplate> = {}): FormTemplate => ({
  id: 'ft-1',
  lineageId: 'ft-1',
  parentVersionId: null,
  title: 'End of PI Survey',
  description: null,
  status: 'PUBLISHED',
  version: 1,
  isActive: true,
  createdBy: 'Admin',
  questions: [],
  createdAt: '',
  ...overrides,
});

const makeStakeholder = (overrides: Partial<Stakeholder> = {}): Stakeholder => ({
  id: 's-1',
  name: 'Jane Client',
  email: 'jane@client.com',
  projectIds: [],
  ...overrides,
});

const project: PiProject = { id: 'p-1', name: 'Zebrabox', type: 'External', bonusEligible: 'Yes' };

describe('SendSurveyModalComponent', () => {
  let mockTemplateSvc: {
    templates: ReturnType<typeof signal<FormTemplate[]>>;
    load: ReturnType<typeof vi.fn>;
  };
  let mockStakeholdersSvc: {
    stakeholders: ReturnType<typeof signal<Stakeholder[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
  };
  let mockToast: {
    success: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
    info: ReturnType<typeof vi.fn>;
  };
  let mockApollo: { mutate: ReturnType<typeof vi.fn> };

  const setup = async (templates: FormTemplate[] = [], stakeholders: Stakeholder[] = []) => {
    mockTemplateSvc = { templates: signal(templates), load: vi.fn() };
    mockStakeholdersSvc = {
      stakeholders: signal(stakeholders),
      loading: signal(false),
      load: vi.fn(),
    };
    mockToast = { success: vi.fn(), error: vi.fn(), info: vi.fn() };
    mockApollo = { mutate: vi.fn().mockReturnValue(of({ data: null })) };

    await TestBed.configureTestingModule({
      imports: [SendSurveyModalComponent],
      providers: [
        provideRouter([]),
        { provide: FormTemplateService, useValue: mockTemplateSvc },
        { provide: ToastService, useValue: mockToast },
        { provide: Apollo, useValue: mockApollo },
      ],
    })
      .overrideComponent(SendSurveyModalComponent, {
        set: { providers: [{ provide: StakeholdersService, useValue: mockStakeholdersSvc }] },
      })
      .compileComponents();

    const fixture = TestBed.createComponent(SendSurveyModalComponent);
    fixture.componentRef.setInput('piPeriodId', 'pi-1');
    fixture.componentRef.setInput('projects', [project]);
    fixture.detectChanges();
    return fixture;
  };

  afterEach(() => vi.clearAllMocks());

  it('loads templates and stakeholders on init', async () => {
    await setup();
    expect(mockTemplateSvc.load).toHaveBeenCalledOnce();
    expect(mockStakeholdersSvc.load).toHaveBeenCalledOnce();
  });

  describe('activeTemplate', () => {
    it('is null when no template is active', async () => {
      const fixture = await setup([makeTemplate({ id: 'ft-1', isActive: false })]);
      expect(fixture.componentInstance['activeTemplate']()).toBeNull();
    });

    it('resolves the one active template', async () => {
      const fixture = await setup([
        makeTemplate({ id: 'ft-1', isActive: false }),
        makeTemplate({ id: 'ft-2' }),
      ]);
      expect(fixture.componentInstance['activeTemplate']()?.id).toBe('ft-2');
    });
  });

  describe('recipientBreakdown / totalRecipients', () => {
    it('counts stakeholders per project by projectIds membership', async () => {
      const fixture = await setup(
        [],
        [
          makeStakeholder({ id: 's-1', projectIds: ['p-1'] }),
          makeStakeholder({ id: 's-2', projectIds: ['p-1'] }),
          makeStakeholder({ id: 's-3', projectIds: ['other'] }),
        ],
      );
      expect(fixture.componentInstance['recipientBreakdown']()).toEqual([{ project, count: 2 }]);
      expect(fixture.componentInstance['totalRecipients']()).toBe(2);
    });
  });

  describe('error / canSend', () => {
    it('requires an active template', async () => {
      const fixture = await setup([], [makeStakeholder({ projectIds: ['p-1'] })]);
      expect(fixture.componentInstance['canSend']()).toBe(false);
    });

    it('requires at least one recipient', async () => {
      const fixture = await setup([makeTemplate()], []);
      expect(fixture.componentInstance['canSend']()).toBe(false);
    });

    it('is valid once there is an active template and recipients exist', async () => {
      const fixture = await setup([makeTemplate()], [makeStakeholder({ projectIds: ['p-1'] })]);
      expect(fixture.componentInstance['canSend']()).toBe(true);
    });
  });

  describe('onSend()', () => {
    it('does not call the mutation when invalid', async () => {
      const fixture = await setup();
      await fixture.componentInstance['onSend']();
      expect(mockApollo.mutate).not.toHaveBeenCalled();
    });

    it('calls the mutation with piPeriodId and formTemplateId, toasts the message, and closes', async () => {
      const fixture = await setup([makeTemplate()], [makeStakeholder({ projectIds: ['p-1'] })]);
      mockApollo.mutate.mockReturnValue(
        of({ data: { sendFeedbackSurvey: { message: 'Sent 1 survey invite(s); skipped 0' } } }),
      );
      const emitted: void[] = [];
      fixture.componentInstance.closed.subscribe(() => emitted.push(undefined));

      await fixture.componentInstance['onSend']();

      expect(mockApollo.mutate).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: { input: { piPeriodId: 'pi-1', formTemplateId: 'ft-1' } },
        }),
      );
      expect(mockToast.success).toHaveBeenCalledWith('Sent 1 survey invite(s); skipped 0');
      expect(emitted).toHaveLength(1);
    });

    it('uses the info toast when no invites were sent', async () => {
      const fixture = await setup([makeTemplate()], [makeStakeholder({ projectIds: ['p-1'] })]);
      const message =
        'Sent 0 survey invite(s); skipped 13 (already invited or could not be onboarded)';
      mockApollo.mutate.mockReturnValue(of({ data: { sendFeedbackSurvey: { message } } }));

      await fixture.componentInstance['onSend']();

      expect(mockToast.info).toHaveBeenCalledWith(message);
      expect(mockToast.success).not.toHaveBeenCalled();
    });

    it('does not close on failure', async () => {
      const fixture = await setup([makeTemplate()], [makeStakeholder({ projectIds: ['p-1'] })]);
      mockApollo.mutate.mockImplementation(() => {
        throw new Error('boom');
      });
      const emitted: void[] = [];
      fixture.componentInstance.closed.subscribe(() => emitted.push(undefined));

      await expect(fixture.componentInstance['onSend']()).rejects.toThrow('boom');

      expect(emitted).toHaveLength(0);
    });
  });

  describe('onCancel()', () => {
    it('emits closed', async () => {
      const fixture = await setup();
      const emitted: void[] = [];
      fixture.componentInstance.closed.subscribe(() => emitted.push(undefined));
      fixture.componentInstance['onCancel']();
      expect(emitted).toHaveLength(1);
    });
  });
});
