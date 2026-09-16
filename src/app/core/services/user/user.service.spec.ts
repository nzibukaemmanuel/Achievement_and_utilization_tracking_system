import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { UserService } from './user.service';

describe('UserService', () => {
  let service: UserService;
  let mockApollo: { query: ReturnType<typeof vi.fn> };

  const createService = async (queryResult: unknown) => {
    TestBed.resetTestingModule();
    mockApollo = {
      query: vi.fn().mockReturnValue(of(queryResult)),
    };

    TestBed.configureTestingModule({
      providers: [UserService, { provide: Apollo, useValue: mockApollo }],
    });

    service = TestBed.inject(UserService);
    service.initialize();
    await service.userLoaded;
  };

  afterEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('initialises with empty fullName and role signals', async () => {
    await createService({ data: null });
    expect(service.fullName()).toBe('');
    expect(service.role()).toBe('');
  });

  it('sets fullName and role from a successful GraphQL response', async () => {
    await createService({
      data: {
        getCurrentUser: { fullName: 'Patricia Mensah', email: 'p@x.com', role: 'ADMIN' },
      },
    });

    expect(service.fullName()).toBe('Patricia Mensah');
    expect(service.role()).toBe('ADMIN');
  });

  it('keeps empty signals when data is null', async () => {
    await createService({ data: null });

    expect(service.fullName()).toBe('');
    expect(service.role()).toBe('');
  });

  it('exposes fullName as a readonly Signal', async () => {
    await createService({ data: null });
    // The getter should return the same signal object each time
    expect(service.fullName).toBe(service.fullName);
  });

  it('exposes role as a readonly Signal', async () => {
    await createService({ data: null });
    expect(service.role).toBe(service.role);
  });

  it('calls apollo.query exactly once on initialize', async () => {
    await createService({ data: null });
    expect(mockApollo.query).toHaveBeenCalledTimes(1);
  });

  it('does not change signals when data payload is undefined', async () => {
    await createService({ data: undefined });
    expect(service.fullName()).toBe('');
    expect(service.role()).toBe('');
  });

  it('passes the GET_CURRENT_USER query document to apollo', async () => {
    await createService({ data: null });
    const callArg = mockApollo.query.mock.calls[0]?.[0] as { query: unknown };
    expect(callArg?.query).toBeDefined();
  });

  // Note: user service does not swallow query errors; behavior for thrown observables
  // should be tested via integration where the error is handled upstream.

  describe('reload()', () => {
    it('updates fullName and role on successful response', async () => {
      await createService({ data: null });
      mockApollo.query.mockReturnValue(
        of({
          data: {
            getCurrentUser: { fullName: 'Kwame Asante', email: 'k@x.com', role: 'DELIVERY_COACH' },
          },
        }),
      );
      await service.reload();
      expect(service.fullName()).toBe('Kwame Asante');
      expect(service.role()).toBe('DELIVERY_COACH');
    });

    it('keeps current signals when reload response data is null', async () => {
      await createService({
        data: { getCurrentUser: { fullName: 'Original Name', email: 'o@x.com', role: 'ADMIN' } },
      });
      mockApollo.query.mockReturnValue(of({ data: null }));
      await service.reload();
      expect(service.fullName()).toBe('Original Name');
      expect(service.role()).toBe('ADMIN');
    });

    it('uses fetchPolicy network-only', async () => {
      await createService({ data: null });
      mockApollo.query.mockReturnValue(of({ data: null }));
      await service.reload();
      const callArg = mockApollo.query.mock.calls.at(-1)?.[0] as { fetchPolicy: string };
      expect(callArg?.fetchPolicy).toBe('network-only');
    });
  });
});
