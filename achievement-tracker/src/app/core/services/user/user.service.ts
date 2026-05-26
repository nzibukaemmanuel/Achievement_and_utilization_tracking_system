import { Injectable, Signal, inject, signal } from '@angular/core';
import { GetCurrentUserDocument } from '@graphql/generated';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';

@Injectable( { providedIn: 'root' } )
export class UserService {
  private readonly _fullName = signal( '' );
  private readonly _role = signal( '' );
  private readonly apollo = inject( Apollo );

  constructor() {
    this.loadCurrentUser();
  }

  public get fullName(): Signal<string> {
    return this._fullName.asReadonly();
  }

  public get role(): Signal<string> {
    return this._role.asReadonly();
  }

  private loadCurrentUser(): void {
    firstValueFrom(
      this.apollo.query( {
        query: GetCurrentUserDocument,
      } ),
    ).then( ( { data } ) => {
      if ( !data ) return;
      this._fullName.set( data.getCurrentUser.fullName );
      this._role.set( data.getCurrentUser.role );
    } );
  }
}
