import { describe, it, expect } from 'vitest';
import {
  formatRoleLabel,
  ROLE_LABELS,
  ROLE_OPTIONS,
  ROLE_MANAGEMENT_PAGE_SIZE,
  createRoleManagementColumns,
} from './role-management.data';
import type { TemplateRef } from '@angular/core';
import type { RoleAssignment } from '@core/types/role-management.types';

const mockRef = {} as TemplateRef<{ $implicit: RoleAssignment }>;

describe('role-management.data', () => {
  describe('ROLE_LABELS', () => {
    it('contains all expected role keys', () => {
      expect(ROLE_LABELS['ADMIN']).toBe('Admin');
      expect(ROLE_LABELS['DELIVERY_COACH']).toBe('Delivery Coach');
      expect(ROLE_LABELS['STAFFING_TEAM']).toBe('Staffing Team');
      expect(ROLE_LABELS['FINANCE']).toBe('Finance');
      expect(ROLE_LABELS['EMPLOYEE']).toBe('Employee');
    });
  });

  describe('ROLE_OPTIONS', () => {
    it('starts with an empty-value "Role" option', () => {
      expect(ROLE_OPTIONS[0]).toEqual({ value: '', label: 'Role' });
    });

    it('contains 5 options total', () => {
      expect(ROLE_OPTIONS.length).toBe(5);
    });
  });

  describe('ROLE_MANAGEMENT_PAGE_SIZE', () => {
    it('is 10', () => {
      expect(ROLE_MANAGEMENT_PAGE_SIZE).toBe(10);
    });
  });

  describe('formatRoleLabel', () => {
    it('returns Admin for ADMIN', () => {
      expect(formatRoleLabel('ADMIN')).toBe('Admin');
    });

    it('returns Delivery Coach for DELIVERY_COACH', () => {
      expect(formatRoleLabel('DELIVERY_COACH')).toBe('Delivery Coach');
    });

    it('returns the raw key for unknown roles', () => {
      expect(formatRoleLabel('SUPER_USER')).toBe('SUPER_USER');
    });

    it('returns Employee for EMPLOYEE', () => {
      expect(formatRoleLabel('EMPLOYEE')).toBe('Employee');
    });

    it('returns the raw key for removed roles', () => {
      expect(formatRoleLabel('HR')).toBe('HR');
    });
  });

  describe('createRoleManagementColumns', () => {
    it('returns 5 columns', () => {
      const cols = createRoleManagementColumns(mockRef, mockRef);
      expect(cols.length).toBe(5);
    });

    it('first column header is User', () => {
      const cols = createRoleManagementColumns(mockRef, mockRef);
      expect(cols[0].header).toBe('User');
    });

    it('second column header is Role and formats via formatRoleLabel', () => {
      const cols = createRoleManagementColumns(mockRef, mockRef);
      const roleCol = cols[1];
      expect(roleCol.header).toBe('Role');
      const cell = (roleCol as { cell: (item: RoleAssignment) => string }).cell;
      expect(cell({ role: 'HR' } as RoleAssignment)).toBe('HR');
      expect(cell({ role: 'ADMIN' } as RoleAssignment)).toBe('Admin');
    });

    it('third column returns assignedAt', () => {
      const cols = createRoleManagementColumns(mockRef, mockRef);
      const col = cols[2];
      const cell = (col as { cell: (item: RoleAssignment) => string }).cell;
      expect(cell({ assignedAt: '1 Jan 2025' } as RoleAssignment)).toBe('1 Jan 2025');
    });

    it('fourth column returns assignedBy', () => {
      const cols = createRoleManagementColumns(mockRef, mockRef);
      const col = cols[3];
      const cell = (col as { cell: (item: RoleAssignment) => string }).cell;
      expect(cell({ assignedBy: 'Manager' } as RoleAssignment)).toBe('Manager');
    });

    it('last column header is Action', () => {
      const cols = createRoleManagementColumns(mockRef, mockRef);
      expect(cols[4].header).toBe('Action');
    });
  });
});
