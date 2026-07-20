import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { MyFeedbackInvitesService } from './my-feedback-invites.service';

const makeGqlInvite = (overrides: Record<string, unknown> = {}) => ({
  id: 'invite-1',
  project: { id: 'p-1', name: 'Zebrabox' },
  piPeriod: { id: 'pi-1', code: 'PI-2026-1' },
  formTemplate: { id: 'ft-1', title: 'End of PI Survey' },
  status: 'PENDING',
  sentAt: '2026-07-01T00:00:00Z',
  ...overrides,
});

describe('MyFeedbackInvitesService', () => {
  let service: MyFeedbackInvitesService;
  let mockApollo: { query: ReturnType<typeof vi.fn> };

  const setup = async (queryData: unknown = { myFeedbackInvites: [] }) => {
    TestBed.resetTestingModule();
    mockApollo = { query: vi.fn().mockReturnValue(of({ data: queryData })) };

    TestBed.configureTestingModule({
      providers: [MyFeedbackInvitesService, { provide: Apollo, useValue: mockApollo }],
    });

    service = TestBed.inject(MyFeedbackInvitesService);
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  };

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('populates invites from the query result on construction', async () => {
    await setup({ myFeedbackInvites: [makeGqlInvite()] });
    expect(service.invites()).toHaveLength(1);
    expect(service.invites()[0]).toEqual({
      id: 'invite-1',
      projectName: 'Zebrabox',
      piPeriodCode: 'PI-2026-1',
      formTemplateId: 'ft-1',
      formTemplateTitle: 'End of PI Survey',
      status: 'PENDING',
      sentAt: '2026-07-01T00:00:00Z',
    });
  });

  it('sets loading to false after success', async () => {
    await setup();
    expect(service.loading()).toBe(false);
  });

  it('does nothing when data is null', async () => {
    await setup(null as unknown as { myFeedbackInvites: unknown[] });
    expect(service.invites()).toHaveLength(0);
  });

  it('sets loading to false after failure', async () => {
    TestBed.resetTestingModule();
    mockApollo = {
      query: vi.fn().mockImplementation(() => {
        throw new Error('boom');
      }),
    };
    TestBed.configureTestingModule({
      providers: [MyFeedbackInvitesService, { provide: Apollo, useValue: mockApollo }],
    });
    service = TestBed.inject(MyFeedbackInvitesService);
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    expect(service.loading()).toBe(false);
  });

  it('load() re-fetches on demand', async () => {
    await setup({ myFeedbackInvites: [makeGqlInvite()] });
    mockApollo.query.mockReturnValue(of({ data: { myFeedbackInvites: [] } }));
    service.load();
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    expect(service.invites()).toHaveLength(0);
  });
});
