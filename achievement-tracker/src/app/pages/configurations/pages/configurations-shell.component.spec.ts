import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { EMPTY } from 'rxjs';
import { signal } from '@angular/core';
import { ConfigurationsShellComponent } from './configurations-shell.component';
import { UserService } from '@core/services/user/user.service';
import { AuditLogService } from '@core/services/audit-log/audit-log.service';
import { RoleManagementActionsService } from '@core/services/role-management/role-management-actions.service';
import { BonusConfigurationActionsService } from '@core/services/bonus-configuration/bonus-configuration-actions.service';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const asAny = (x: unknown) => x as any;

const mockRouter = {
  url: '/configurations',
  events: EMPTY,
  navigate: vi.fn().mockResolvedValue(true),
};

const mockUserService = { role: vi.fn(() => null) };

const mockAuditLogSvc = {
  loading: signal(false).asReadonly(),
  loadAuditLogs: vi.fn().mockResolvedValue(undefined),
};

const mockRoleManagementActions = {
  showAddUserModal: signal(false).asReadonly(),
  open: vi.fn(),
  close: vi.fn(),
};

const mockBonusConfigActions = {
  saving: signal(false).asReadonly(),
  hasChanges: signal(false).asReadonly(),
  saveCounter: signal(0).asReadonly(),
  cancelCounter: signal(0).asReadonly(),
  requestSave: vi.fn(),
  requestCancel: vi.fn(),
};

describe('ConfigurationsShellComponent', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [ConfigurationsShellComponent],
      providers: [
        { provide: Router, useValue: mockRouter },
        { provide: UserService, useValue: mockUserService },
        { provide: AuditLogService, useValue: mockAuditLogSvc },
        { provide: RoleManagementActionsService, useValue: mockRoleManagementActions },
        { provide: BonusConfigurationActionsService, useValue: mockBonusConfigActions },
      ],
    });
    // Minimal template — avoids RouterOutlet and other child-component dependency issues.
    TestBed.overrideComponent(ConfigurationsShellComponent, {
      set: { template: '<div></div>' },
    });
  });

  it('creates the component', () => {
    const fixture = TestBed.createComponent(ConfigurationsShellComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders without errors after detectChanges', () => {
    const fixture = TestBed.createComponent(ConfigurationsShellComponent);
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  describe('role-based computeds — null role', () => {
    it('isAdmin is false', () => {
      const fixture = TestBed.createComponent(ConfigurationsShellComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).isAdmin()).toBe(false);
    });

    it('canCreateFramework is false', () => {
      const fixture = TestBed.createComponent(ConfigurationsShellComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).canCreateFramework()).toBe(false);
    });

    it('canAccessScoringFrameworks is false', () => {
      const fixture = TestBed.createComponent(ConfigurationsShellComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).canAccessScoringFrameworks()).toBe(false);
    });

    it('canAccessAuditLog is false', () => {
      const fixture = TestBed.createComponent(ConfigurationsShellComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).canAccessAuditLog()).toBe(false);
    });

    it('canAccessStaffingTabs is false', () => {
      const fixture = TestBed.createComponent(ConfigurationsShellComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).canAccessStaffingTabs()).toBe(false);
    });

    it('canSeeBonusTab is false', () => {
      const fixture = TestBed.createComponent(ConfigurationsShellComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).canSeeBonusTab()).toBe(false);
    });
  });

  describe('URL-based computeds — /configurations', () => {
    it('isScoringFrameworks is false', () => {
      const fixture = TestBed.createComponent(ConfigurationsShellComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).isScoringFrameworks()).toBe(false);
    });

    it('isRoleManagement is false', () => {
      const fixture = TestBed.createComponent(ConfigurationsShellComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).isRoleManagement()).toBe(false);
    });

    it('isAuditLog is false', () => {
      const fixture = TestBed.createComponent(ConfigurationsShellComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).isAuditLog()).toBe(false);
    });

    it('isBonusConfiguration is false', () => {
      const fixture = TestBed.createComponent(ConfigurationsShellComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).isBonusConfiguration()).toBe(false);
    });
  });

  describe('URL-based computeds — /configurations/scoring-frameworks', () => {
    beforeEach(() => {
      TestBed.overrideProvider(Router, {
        useValue: { ...mockRouter, url: '/configurations/scoring-frameworks', events: EMPTY },
      });
    });

    it('isScoringFrameworks is true', () => {
      const fixture = TestBed.createComponent(ConfigurationsShellComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).isScoringFrameworks()).toBe(true);
    });
  });

  describe('URL-based computeds — /configurations/role-management', () => {
    beforeEach(() => {
      TestBed.overrideProvider(Router, {
        useValue: { ...mockRouter, url: '/configurations/role-management', events: EMPTY },
      });
    });

    it('isRoleManagement is true', () => {
      const fixture = TestBed.createComponent(ConfigurationsShellComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).isRoleManagement()).toBe(true);
    });
  });

  describe('tabs computed', () => {
    it('returns an array of tab items', () => {
      const fixture = TestBed.createComponent(ConfigurationsShellComponent);
      fixture.detectChanges();
      const tabs = asAny(fixture.componentInstance).tabs();
      expect(Array.isArray(tabs)).toBe(true);
      expect(tabs.length).toBeGreaterThan(0);
    });

    it('maps visibility flags onto each tab', () => {
      const fixture = TestBed.createComponent(ConfigurationsShellComponent);
      fixture.detectChanges();
      const tabs = asAny(fixture.componentInstance).tabs();
      const scoringTab = tabs.find((t: { route: string }) => t.route === 'scoring-frameworks');
      expect(scoringTab).toBeDefined();
      expect(scoringTab.visible).toBe(false);
    });
  });

  describe('onRefreshAuditLog()', () => {
    it('calls auditLogSvc.loadAuditLogs with page 0 and size 500', () => {
      const fixture = TestBed.createComponent(ConfigurationsShellComponent);
      fixture.detectChanges();
      asAny(fixture.componentInstance).onRefreshAuditLog();
      expect(mockAuditLogSvc.loadAuditLogs).toHaveBeenCalledWith(0, 500);
    });
  });
});
