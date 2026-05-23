import { Injectable, Signal, inject, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { GET_CURRENT_USER, type GetCurrentUserResponse } from '@core/graphql/user.operations';

@Injectable({ providedIn: 'root' })
export class UserService {
  public readonly fullName: Signal<string>;
  public readonly role: Signal<string>;

  private readonly _fullName = signal('');
  private readonly _role = signal('');
  private readonly apollo = inject(Apollo);

  constructor() {
    this.fullName = this._fullName.asReadonly();
    this.role = this._role.asReadonly();
    this.loadCurrentUser();
  }

  private loadCurrentUser(): void {
    firstValueFrom(
      this.apollo.query<GetCurrentUserResponse>({
        query: GET_CURRENT_USER,
      }),
    ).then(({ data }) => {
      if (!data) return;
      this._fullName.set(data.getCurrentUser.fullName);
      this._role.set(data.getCurrentUser.role);
    });
  }
}
