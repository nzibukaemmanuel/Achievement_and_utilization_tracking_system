import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { MySurveysPageComponent } from './my-surveys-page.component';
import { MyFeedbackInvitesService } from '@core/services/feedback-invites/my-feedback-invites.service';
import { AuthService } from '@core/services/auth/auth.service';
import type { FeedbackInvite } from '@core/types/feedback-invite.types';

const makeInvite = (overrides: Partial<FeedbackInvite> = {}): FeedbackInvite => ({
  id: 'invite-1',
  projectName: 'Zebrabox',
  piPeriodCode: 'PI-2026-1',
  formTemplateId: 'ft-1',
  formTemplateTitle: 'End of PI Survey',
  status: 'PENDING',
  sentAt: '2026-07-01T00:00:00Z',
  questions: [],
  ...overrides,
});

describe('MySurveysPageComponent', () => {
  let mockInvitesSvc: {
    invites: ReturnType<typeof signal<FeedbackInvite[]>>;
    loading: ReturnType<typeof signal<boolean>>;
  };

  const setup = async (invites: FeedbackInvite[] = [], loading = false) => {
    mockInvitesSvc = { invites: signal(invites), loading: signal(loading) };

    await TestBed.configureTestingModule({
      imports: [MySurveysPageComponent],
      providers: [
        provideRouter([]),
        { provide: MyFeedbackInvitesService, useValue: mockInvitesSvc },
        { provide: Apollo, useValue: { query: vi.fn(), mutate: vi.fn() } },
        { provide: AuthService, useValue: { logout: vi.fn() } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(MySurveysPageComponent);
    fixture.detectChanges();
    return fixture;
  };

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('shows a spinner while loading', async () => {
    const fixture = await setup([], true);
    expect(fixture.nativeElement.querySelector('auts-spinner')).toBeTruthy();
  });

  it('shows an empty state when there are no invites', async () => {
    const fixture = await setup([]);
    const content = fixture.nativeElement.textContent;
    expect(content).toContain('No pending surveys');
  });

  it('lists each invite with its template title and project/PI context', async () => {
    const fixture = await setup([makeInvite()]);
    const content = fixture.nativeElement.textContent;
    expect(content).toContain('End of PI Survey');
    expect(content).toContain('Zebrabox');
    expect(content).toContain('PI-2026-1');
  });

  it('navigates to the invite-specific route when Start Survey is clicked', async () => {
    const fixture = await setup([makeInvite({ id: 'invite-42' })]);
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const buttons: HTMLButtonElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('button'),
    );
    const startButton = buttons.find((button) => button.textContent?.includes('Start Survey'));
    startButton?.click();
    expect(navigateSpy).toHaveBeenCalledOnce();
    expect(router.serializeUrl(navigateSpy.mock.calls[0][0] as UrlTree)).toBe(
      '/my-surveys/invite-42',
    );
  });
});
