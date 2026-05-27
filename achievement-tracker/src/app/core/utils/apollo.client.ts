import { inject } from '@angular/core';
import {
  ApolloLink,
  CombinedGraphQLErrors,
  CombinedProtocolErrors,
  InMemoryCache,
  ApolloClient,
} from '@apollo/client';
import { ErrorLink } from '@apollo/client/link/error';
import { HttpLink } from 'apollo-angular/http';
import { ToastService } from '@core/services/toast/toast.service';
import { environment } from '@environments/environment';
import { AuthService } from '@core/services/auth/auth.service';
import { GraphQLErrorClassification } from '@core/types/graphql.types';

export const apolloClient = () => {
  const httpLink = inject( HttpLink );
  const toastService = inject( ToastService );
  const authService = inject( AuthService );

  const authLink = new ApolloLink( ( operation, forward ) => {
    const token = authService.token;
    operation.setContext( ( { headers = {} } ) => ( {
      headers: token ? { ...headers, Authorization: `Bearer ${token}` } : headers,
    } ) );

    if ( !forward ) {
      throw new Error( 'Apollo auth link is missing a downstream handler' );
    }

    return forward( operation );
  } );

  const errorLink = new ErrorLink( ( { error } ) => {
    if ( CombinedGraphQLErrors.is( error ) ) {
      error.errors.forEach( ( { message, extensions } ) => {
        const classification = extensions?.['classification'] as GraphQLErrorClassification;
        const fieldErrors = extensions?.['errors'] as string[] | undefined;

        switch ( classification ) {
          case 'UNAUTHORIZED':
            toastService.error( 'Session expired. Please log in again.' );
            break;
          case 'FORBIDDEN':
            toastService.error( 'You do not have permission to perform this action.' );
            break;
          case 'NOT_FOUND':
            toastService.error( message );
            break;
          case 'BAD_REQUEST':
            toastService.error( fieldErrors?.length ? fieldErrors.join( '\n' ) : message );
            break;
          default:
            toastService.error( message ?? 'An unexpected error occurred.' );
        }
      } );
    } else if ( CombinedProtocolErrors.is( error ) ) {
      error.errors.forEach( ( { message } ) => {
        toastService.error( `Protocol error: ${message}` );
      } );
    } else {
      toastService.error(
        `Network error: ${error instanceof Error ? error.message : 'An unexpected network error occurred.'}`,
      );
    }
  } );

  return {
    cache: new InMemoryCache( {
      typePolicies: {
        // Match the GraphQL Type Name of the items inside the content array
        PiPeriod: {
          fields: {
            status: {
              // Automatically converts "IN_PROGRESS" -> "In Progress"
              read( backendStatus: string ) {
                if ( !backendStatus ) return backendStatus;
                return backendStatus
                  .toLowerCase()
                  .replace( /_/g, ' ' )
                  .replace( /\b\w/g, char => char.toUpperCase() ); // Title Case
              }
            }
          }
        }
      }
    } ),
    link: ApolloLink.from( [
      authLink,
      errorLink,
      httpLink.create( { uri: environment.graphqlUrl, withCredentials: true } ),
    ] ),
  } satisfies ApolloClient.Options;
};
