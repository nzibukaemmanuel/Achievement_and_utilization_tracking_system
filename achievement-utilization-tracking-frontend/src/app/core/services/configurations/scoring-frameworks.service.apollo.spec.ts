import { TestBed } from '@angular/core/testing';
import { ApolloClient, ApolloLink, InMemoryCache } from '@apollo/client';
import { Apollo } from 'apollo-angular';
import { GraphQLError } from 'graphql';
import { Observable, from, of } from 'rxjs';
import { ScoringFrameworksService } from './scoring-frameworks.service';

/**
 * Runs the service against a real Apollo client whose "server" answers with a real GraphQL error,
 * so activation is proven against the responses and errors Apollo actually produces, not ones
 * built by hand.
 */
describe('ScoringFrameworksService with a real Apollo client', () => {
  const framework = (isActive: boolean) => ({
    __typename: 'ScoringFramework',
    id: '1',
    name: 'Standard',
    isActive,
    createdAt: '',
    createdBy: { __typename: 'User', id: 'u-1', fullName: 'Alice' },
    metricConfigurations: [],
  });

  /** The mutation field each request asked for, so a test can prove which mutation was sent. */
  let requestedFields: string[];

  beforeEach(() => {
    requestedFields = [];
  });

  const setup = (activateResponse: () => Observable<unknown>, initiallyActive = false) => {
    const link = new ApolloLink((operation) => {
      const definition = operation.query.definitions[0];
      if (definition?.kind === 'OperationDefinition' && definition.operation === 'mutation') {
        const field = definition.selectionSet.selections[0];
        if (field?.kind === 'Field') requestedFields.push(field.name.value);
      }
      if (
        operation.operationName === 'ActivateScoringFramework' ||
        operation.operationName === 'DeactivateScoringFramework'
      ) {
        return activateResponse() as never;
      }
      return of({
        data: {
          scoringFrameworks: {
            __typename: 'ScoringFrameworkPage',
            content: [framework(initiallyActive)],
            meta: { __typename: 'Meta', totalElements: 1, totalPages: 1, currentPage: 0 },
          },
        },
      }) as never;
    });
    const client = new ApolloClient({ cache: new InMemoryCache(), link });
    const apollo = {
      query: (options: never) => from(client.query(options)),
      mutate: (options: never) => from(client.mutate(options)),
    };
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [ScoringFrameworksService, { provide: Apollo, useValue: apollo }],
    });
    return TestBed.inject(ScoringFrameworksService);
  };

  const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('activates normally when the server accepts it', async () => {
    const service = setup(() => of({ data: { activateScoringFramework: framework(true) } }));
    await settle();

    await expect(service.activate('1')).resolves.toBeUndefined();

    expect(service.frameworks()[0]?.status).toBe('Active');
  });

  it('deactivates an active framework and marks it Deactivated', async () => {
    const service = setup(
      () => of({ data: { deactivateScoringFramework: framework(false) } }),
      true,
    );
    await settle();
    expect(service.frameworks()[0]?.status).toBe('Active');

    await expect(service.deactivate('1')).resolves.toBeUndefined();

    expect(service.frameworks()[0]?.status).toBe('Deactivated');
  });

  it('sends the deactivate mutation, not the activate one', async () => {
    const service = setup(
      () => of({ data: { deactivateScoringFramework: framework(false) } }),
      true,
    );
    await settle();

    await service.deactivate('1');

    expect(requestedFields).toEqual(['deactivateScoringFramework']);
  });

  it('sends the activate mutation when activating', async () => {
    const service = setup(() => of({ data: { activateScoringFramework: framework(true) } }));
    await settle();

    await service.activate('1');

    expect(requestedFields).toEqual(['activateScoringFramework']);
  });

  it('does not hide a different server error', async () => {
    const service = setup(() =>
      of({ data: null, errors: [new GraphQLError('Framework is locked')] }),
    );
    await settle();

    await expect(service.activate('1')).rejects.toBeTruthy();

    expect(service.frameworks()[0]?.status).toBe('Deactivated');
  });
});
