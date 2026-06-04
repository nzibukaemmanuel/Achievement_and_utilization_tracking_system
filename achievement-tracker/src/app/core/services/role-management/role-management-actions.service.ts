import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class RoleManagementActionsService {
  public readonly showAddUserModal = signal(false);

  public open(): void {
    this.showAddUserModal.set(true);
  }

  public close(): void {
    this.showAddUserModal.set(false);
  }
}
