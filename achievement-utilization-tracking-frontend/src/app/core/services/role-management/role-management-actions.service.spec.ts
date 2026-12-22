import { TestBed } from '@angular/core/testing';
import { RoleManagementActionsService } from './role-management-actions.service';

describe('RoleManagementActionsService', () => {
  let service: RoleManagementActionsService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(RoleManagementActionsService);
  });

  it('should create', () => {
    expect(service).toBeTruthy();
  });

  it('showAddUserModal starts as false', () => {
    expect(service.showAddUserModal()).toBe(false);
  });

  it('open sets showAddUserModal to true', () => {
    service.open();
    expect(service.showAddUserModal()).toBe(true);
  });

  it('close sets showAddUserModal to false', () => {
    service.open();
    service.close();
    expect(service.showAddUserModal()).toBe(false);
  });

  it('open then close then open works correctly', () => {
    service.open();
    service.close();
    service.open();
    expect(service.showAddUserModal()).toBe(true);
  });
});
