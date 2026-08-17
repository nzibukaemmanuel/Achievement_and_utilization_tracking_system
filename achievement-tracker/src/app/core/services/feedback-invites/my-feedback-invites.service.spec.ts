import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { MyFeedbackInvitesService } from './my-feedback-invites.service';

const makeGqlInvite = (overrides: Record<string, unknown> = {}) => ({
  id: 'invite-1',
  project: { id: 'p-1', name: 'Zebrabox' },
  piPeriod: { id: 'pi-1', code: 'PI-2026-1', startDate: '2026-03-01', endDate: '2026-05-31' },
  formTemplate: { id: 'ft-1', title: 'End of PI Survey', questions: [] },
  status: 'PENDING',
  sentAt: '2026-07-01T00:00:00Z',
  ...overrides,
});

describe('MyFeedbackInvitesService', () => {
  let service: MyFeedbackInvitesService;
  let mockApollo: { query: ReturnType<typeof vi.fn>; mutate: ReturnType<typeof vi.fn> };

  const setup = async (queryData: unknown = { myFeedbackInvites: [] }) => {
    TestBed.resetTestingModule();
    mockApollo = {
      query: vi.fn().mockReturnValue(of({ data: queryData })),
      mutate: vi.fn().mockReturnValue(of({ data: null })),
    };

    TestBed.configureTestingModule({
      providers: [MyFeedbackInvitesService, { provide: Apollo, useValue: mockApollo }],
    });

    service = TestBed.inject(MyFeedbackInvitesService);
    service.load();
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  };

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('populates invites from the query result on load()', async () => {
    await setup({ myFeedbackInvites: [makeGqlInvite()] });
    expect(service.invites()).toHaveLength(1);
    expect(service.invites()[0]).toEqual({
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
      mutate: vi.fn().mockReturnValue(of({ data: null })),
    };
    TestBed.configureTestingModule({
      providers: [MyFeedbackInvitesService, { provide: Apollo, useValue: mockApollo }],
    });
    service = TestBed.inject(MyFeedbackInvitesService);
    service.load();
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

  describe('loadDetail()', () => {
    it('populates detail from the query result', async () => {
      await setup({ myFeedbackInvites: [] });
      mockApollo.query.mockReturnValue(of({ data: { myFeedbackInvite: makeGqlInvite() } }));
      await service.loadDetail('invite-1');
      expect(service.detail()?.projectName).toBe('Zebrabox');
    });

    it('sets detailLoading to false after success', async () => {
      await setup({ myFeedbackInvites: [] });
      mockApollo.query.mockReturnValue(of({ data: { myFeedbackInvite: makeGqlInvite() } }));
      await service.loadDetail('invite-1');
      expect(service.detailLoading()).toBe(false);
    });

    it('sets detailLoading to false after failure', async () => {
      await setup({ myFeedbackInvites: [] });
      mockApollo.query.mockImplementation(() => {
        throw new Error('boom');
      });
      await service.loadDetail('invite-1');
      expect(service.detailLoading()).toBe(false);
    });

    it('does nothing when data is null', async () => {
      await setup({ myFeedbackInvites: [] });
      mockApollo.query.mockReturnValue(of({ data: null }));
      await service.loadDetail('invite-1');
      expect(service.detail()).toBeNull();
    });
  });

  describe('clearDetail()', () => {
    it('clears the detail signal', async () => {
      await setup({ myFeedbackInvites: [] });
      mockApollo.query.mockReturnValue(of({ data: { myFeedbackInvite: makeGqlInvite() } }));
      await service.loadDetail('invite-1');
      expect(service.detail()).not.toBeNull();
      service.clearDetail();
      expect(service.detail()).toBeNull();
    });
  });

  describe('submit()', () => {
    it('updates the invite status to SUBMITTED in place and returns true on success', async () => {
      await setup({ myFeedbackInvites: [makeGqlInvite()] });
      mockApollo.mutate.mockReturnValue(of({ data: { submitFeedbackResponse: { id: 'r-1' } } }));
      const result = await service.submit('invite-1', [
        { questionId: 'q-1', rowKey: null, value: 'Great' },
      ]);
      expect(result).toBe(true);
      expect(service.invites()).toHaveLength(1);
      expect(service.invites()[0].status).toBe('SUBMITTED');
    });

    it('returns false and keeps the invite when the mutation returns null data', async () => {
      await setup({ myFeedbackInvites: [makeGqlInvite()] });
      mockApollo.mutate.mockReturnValue(of({ data: { submitFeedbackResponse: null } }));
      const result = await service.submit('invite-1', []);
      expect(result).toBe(false);
      expect(service.invites()).toHaveLength(1);
    });

    it('returns false on error', async () => {
      await setup({ myFeedbackInvites: [makeGqlInvite()] });
      mockApollo.mutate.mockImplementation(() => {
        throw new Error('boom');
      });
      const result = await service.submit('invite-1', []);
      expect(result).toBe(false);
    });
  });
});
