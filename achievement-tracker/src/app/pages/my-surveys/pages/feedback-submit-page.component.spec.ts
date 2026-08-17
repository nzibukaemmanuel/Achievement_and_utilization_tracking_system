import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { FeedbackSubmitPageComponent } from './feedback-submit-page.component';
import { FormRendererComponent } from '@shared/components/form-renderer/form-renderer.component';
import { MyFeedbackInvitesService } from '@core/services/feedback-invites/my-feedback-invites.service';
import { AuthService } from '@core/services/auth/auth.service';
import { UserService } from '@core/services/user/user.service';
import type { FeedbackInvite } from '@core/types/feedback-invite.types';
import type { Question } from '@core/types/form-template.types';

const requiredQuestion: Question = {
  id: 'q-1',
  type: 'SHORT_TEXT',
  label: 'What went well?',
  helpText: null,
  required: true,
  position: 0,
  config: null,
  isSatisfactionQuestion: false,
};

const makeInvite = (overrides: Partial<FeedbackInvite> = {}): FeedbackInvite => ({
  id: 'invite-1',
  projectName: 'Zebrabox',
  piPeriodCode: 'PI-2026-1',
  piPeriodStartDate: '2026-03-01',
  piPeriodEndDate: '2026-05-31',
  formTemplateId: 'ft-1',
  formTemplateTitle: 'End of PI Survey',
  status: 'PENDING',
  sentAt: '2026-07-01T00:00:00Z',
  questions: [requiredQuestion],
  ...overrides,
});

describe('FeedbackSubmitPageComponent', () => {
  let mockInvitesSvc: {
    detail: ReturnType<typeof signal<FeedbackInvite | null>>;
    detailLoading: ReturnType<typeof signal<boolean>>;
    loadDetail: ReturnType<typeof vi.fn>;
    clearDetail: ReturnType<typeof vi.fn>;
    submit: ReturnType<typeof vi.fn>;
  };

  const setup = async (
    invite: FeedbackInvite | undefined,
    loading = false,
    role = 'STAKEHOLDER',
  ) => {
    mockInvitesSvc = {
      detail: signal(invite ?? null),
      detailLoading: signal(loading),
      loadDetail: vi.fn(),
      clearDetail: vi.fn(),
      submit: vi.fn().mockResolvedValue(true),
    };

    await TestBed.configureTestingModule({
      imports: [FeedbackSubmitPageComponent],
      providers: [
        provideRouter([]),
        { provide: MyFeedbackInvitesService, useValue: mockInvitesSvc },
        { provide: Apollo, useValue: { query: vi.fn(), mutate: vi.fn() } },
        { provide: AuthService, useValue: { logout: vi.fn() } },
        { provide: UserService, useValue: { fullName: signal(''), role: signal(role) } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => invite?.id ?? 'invite-1' } } },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(FeedbackSubmitPageComponent);
    fixture.detectChanges();
    return fixture;
  };

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('shows a spinner while loading', async () => {
    const fixture = await setup(makeInvite(), true);
    expect(fixture.nativeElement.querySelector('auts-spinner')).toBeTruthy();
  });

  it('shows an empty state when the invite is not found', async () => {
    const fixture = await setup(undefined);
    expect(fixture.nativeElement.textContent).toContain('Survey not found');
  });

  it('fetches the invite detail by route id on init', async () => {
    await setup(makeInvite());
    expect(mockInvitesSvc.clearDetail).toHaveBeenCalledOnce();
    expect(mockInvitesSvc.loadDetail).toHaveBeenCalledWith('invite-1');
  });

  it('renders the form renderer with the template title and context', async () => {
    const fixture = await setup(makeInvite());
    const content = fixture.nativeElement.textContent;
    expect(content).toContain('End of PI Survey');
    expect(content).toContain('Zebrabox');
    expect(fixture.nativeElement.querySelector('auts-form-renderer')).toBeTruthy();
  });

  it('shows the PI period month range and a period-scope instruction', async () => {
    const fixture = await setup(makeInvite());
    const content = fixture.nativeElement.textContent;
    expect(content).toContain('March 2026');
    expect(content).toContain('May 2026');
    expect(content).toContain('Please base your feedback only on your experience');
  });

  describe('onSubmit()', () => {
    it('does not submit when the form is invalid', async () => {
      const fixture = await setup(makeInvite());
      await fixture.componentInstance['onSubmit']();
      expect(mockInvitesSvc.submit).not.toHaveBeenCalled();
    });

    it('submits the answers and shows the thank-you screen on success', async () => {
      const fixture = await setup(makeInvite());
      const renderer = fixture.componentInstance['_formRenderer']() as FormRendererComponent;
      renderer['setValue'](requiredQuestion, 'Great teamwork');

      await fixture.componentInstance['onSubmit']();
      fixture.detectChanges();

      expect(mockInvitesSvc.submit).toHaveBeenCalledWith('invite-1', [
        { questionId: 'q-1', rowKey: null, value: 'Great teamwork' },
      ]);
      expect(fixture.nativeElement.textContent).toContain('Thank you');
      expect(fixture.nativeElement.textContent).toContain('Done');
    });

    it("routes the Done button to the current role's home route", async () => {
      const fixture = await setup(makeInvite(), false, 'DELIVERY_COACH');
      const renderer = fixture.componentInstance['_formRenderer']() as FormRendererComponent;
      renderer['setValue'](requiredQuestion, 'Great teamwork');

      await fixture.componentInstance['onSubmit']();
      fixture.detectChanges();

      expect(fixture.componentInstance['homeRoute']()).toBe('/dashboard');
    });

    it('routes the Done button to /my-surveys for a Stakeholder', async () => {
      const fixture = await setup(makeInvite(), false, 'STAKEHOLDER');
      const renderer = fixture.componentInstance['_formRenderer']() as FormRendererComponent;
      renderer['setValue'](requiredQuestion, 'Great teamwork');

      await fixture.componentInstance['onSubmit']();
      fixture.detectChanges();

      expect(fixture.componentInstance['homeRoute']()).toBe('/my-surveys');
    });

    it('does not show the thank-you screen when submission fails', async () => {
      const fixture = await setup(makeInvite());
      mockInvitesSvc.submit.mockResolvedValue(false);
      const renderer = fixture.componentInstance['_formRenderer']() as FormRendererComponent;
      renderer['setValue'](requiredQuestion, 'Great teamwork');

      await fixture.componentInstance['onSubmit']();
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).not.toContain('Thank you');
    });
  });
});
