import { Injector, inject } from '@angular/core';
import {
  ApolloLink,
  CombinedGraphQLErrors,
  CombinedProtocolErrors,
  InMemoryCache,
  ApolloClient,
} from '@apollo/client';
import { ErrorLink } from '@apollo/client/link/error';
import { HttpLink } from 'apollo-angular/http';
import { Router } from '@angular/router';
import { ToastService } from '@core/services/toast/toast.service';
import { UserService } from '@core/services/user/user.service';
import { environment } from '@environments/environment';
import { AuthService } from '@core/services/auth/auth.service';
import { GraphQLErrorClassification } from '@core/types/graphql.types';
import { hasRole } from '@helpers/permissions';

export const apolloClient = () => {
  const httpLink = inject(HttpLink);
  const toastService = inject(ToastService);
  const authService = inject(AuthService);
  const injector = inject(Injector);

  const authLink = new ApolloLink((operation, forward) => {
    const token = authService.token;
    operation.setContext(({ headers = {} }) => ({
      headers: token ? { ...headers, Authorization: `Bearer ${token}` } : headers,
    }));

    if (!forward) {
      throw new Error('Apollo auth link is missing a downstream handler');
    }

    return forward(operation);
  });

  const NO_ACTIVE_PERIOD_RE = /no (active|just.ended).{0,20}(period|pi)\b/i;

  const errorLink = new ErrorLink(({ error, operation }) => {
    if (CombinedGraphQLErrors.is(error)) {
      error.errors.forEach(({ message, extensions }) => {
        const classification = extensions?.['classification'] as GraphQLErrorClassification;
        const fieldErrors = extensions?.['errors'] as string[] | undefined;

        switch (classification) {
          case 'UNAUTHORIZED':
            toastService.error('Session expired. Please log in again.');
            break;
          case 'FORBIDDEN':
            if (!operation.getContext()['silentForbidden']) {
              toastService.error('You do not have permission to perform this action.');
            }
            injector
              .get(UserService)
              .reload()
              .then(() => {
                const userService = injector.get(UserService);
                const router = injector.get(Router);
                let snapshot = router.routerState.snapshot.root;
                while (snapshot) {
                  const allowedRoles = snapshot.data?.['allowedRoles'] as
                    | readonly string[]
                    | undefined;
                  if (allowedRoles && !hasRole(userService.role(), allowedRoles)) {
                    router.navigate(['/dashboard']);
                    return;
                  }
                  if (!snapshot.firstChild) break;
                  snapshot = snapshot.firstChild;
                }
              });
            break;
          case 'NOT_FOUND':
            if (operation.getContext()['silentNotFound']) break;
            if (!NO_ACTIVE_PERIOD_RE.test(message ?? '')) {
              toastService.error(message);
            }
            break;
          case 'BAD_REQUEST':
            if (extensions?.['code'] === 'DUPLICATE_FILE_UPLOAD') break;
            if (operation.getContext()['silentBadRequest']) break;
            toastService.error(fieldErrors?.length ? fieldErrors.join('\n') : message);
            break;
          default:
            toastService.error(message ?? 'An unexpected error occurred.');
        }
      });
    } else if (CombinedProtocolErrors.is(error)) {
      error.errors.forEach(({ message }) => {
        toastService.error(`Protocol error: ${message}`);
      });
    } else if (!operation.getContext()['silentNetworkError']) {
      toastService.error(
        `Network error: ${error instanceof Error ? error.message : 'An unexpected network error occurred.'}`,
      );
    }
  });

  return {
    cache: new InMemoryCache(),
    link: ApolloLink.from([
      authLink,
      errorLink,
      httpLink.create({ uri: environment.graphqlUrl, withCredentials: true }),
    ]),
  } satisfies ApolloClient.Options;
};
