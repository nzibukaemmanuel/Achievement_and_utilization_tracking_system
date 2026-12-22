import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { MySurveysPageComponent } from './my-surveys-page.component';
import { MyFeedbackInvitesService } from '@core/services/feedback-invites/my-feedback-invites.service';
import { AuthService } from '@core/services/auth/auth.service';
import { UserService } from '@core/services/user/user.service';
import type { FeedbackInvite } from '@core/types/feedback-invite.types';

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
  questions: [],
  ...overrides,
});

describe('MySurveysPageComponent', () => {
  let mockInvitesSvc: {
    invites: ReturnType<typeof signal<FeedbackInvite[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
  };

  const setup = async (invites: FeedbackInvite[] = [], loading = false, role = 'ADMIN') => {
    mockInvitesSvc = { invites: signal(invites), loading: signal(loading), load: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [MySurveysPageComponent],
      providers: [
        provideRouter([]),
        { provide: MyFeedbackInvitesService, useValue: mockInvitesSvc },
        { provide: Apollo, useValue: { query: vi.fn(), mutate: vi.fn() } },
        { provide: AuthService, useValue: { logout: vi.fn() } },
        { provide: UserService, useValue: { fullName: signal('Test User'), role: signal(role) } },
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
    expect(content).toContain('No Pending Surveys');
  });

  it('lists each invite with its template title and project/PI context', async () => {
    const fixture = await setup([makeInvite()]);
    const content = fixture.nativeElement.textContent;
    expect(content).toContain('End of PI Survey');
    expect(content).toContain('Zebrabox');
    expect(content).toContain('PI-2026-1');
  });

  it('shows a Start Survey button for a PENDING invite', async () => {
    const fixture = await setup([makeInvite({ id: 'invite-42' })]);
    expect(fixture.nativeElement.textContent).toContain('Start Survey');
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

  describe('status filter', () => {
    it('defaults to showing only PENDING invites', async () => {
      const fixture = await setup([
        makeInvite({ id: 'p-1', status: 'PENDING' }),
        makeInvite({ id: 's-1', status: 'SUBMITTED' }),
        makeInvite({ id: 'e-1', status: 'EXPIRED' }),
      ]);
      expect(fixture.componentInstance['filteredInvites']()).toHaveLength(1);
      expect(fixture.componentInstance['filteredInvites']()[0].id).toBe('p-1');
    });

    it('shows only invites matching the selected status', async () => {
      const fixture = await setup([
        makeInvite({ id: 'p-1', status: 'PENDING' }),
        makeInvite({ id: 's-1', status: 'SUBMITTED' }),
        makeInvite({ id: 'e-1', status: 'EXPIRED' }),
      ]);
      fixture.componentInstance['onStatusFilter']('EXPIRED');
      expect(fixture.componentInstance['filteredInvites']().map((i) => i.id)).toEqual(['e-1']);
    });

    it('shows every invite when filter is set to All', async () => {
      const fixture = await setup([
        makeInvite({ id: 'p-1', status: 'PENDING' }),
        makeInvite({ id: 's-1', status: 'SUBMITTED' }),
        makeInvite({ id: 'e-1', status: 'EXPIRED' }),
      ]);
      fixture.componentInstance['onStatusFilter']('');
      expect(fixture.componentInstance['filteredInvites']()).toHaveLength(3);
    });

    it('does not show a Start Survey button for a non-PENDING invite', async () => {
      const fixture = await setup([makeInvite({ id: 's-1', status: 'SUBMITTED' })]);
      fixture.componentInstance['onStatusFilter']('');
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).not.toContain('Start Survey');
    });
  });

  describe('back to app link', () => {
    it('shows the link for a non-Stakeholder role', async () => {
      const fixture = await setup([], false, 'ADMIN');
      expect(fixture.nativeElement.textContent).toContain('Back to App');
    });

    it('hides the link for the Stakeholder role', async () => {
      const fixture = await setup([], false, 'STAKEHOLDER');
      expect(fixture.nativeElement.textContent).not.toContain('Back to App');
    });
  });
});
