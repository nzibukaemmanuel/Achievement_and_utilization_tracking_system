import { TestBed } from '@angular/core/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideRouter, Router } from '@angular/router';
import { EMPTY } from 'rxjs';
import { signal } from '@angular/core';
import { ConfigurationsShellComponent } from './configurations-shell.component';
import { UserService } from '@core/services/user/user.service';
import { AuditLogService } from '@core/services/audit-log/audit-log.service';
import { RoleManagementActionsService } from '@core/services/role-management/role-management-actions.service';
import { BonusConfigurationActionsService } from '@core/services/bonus-configuration/bonus-configuration-actions.service';
import { UserRole } from '@core/enums/user-role.enum';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const asAny = (x: unknown) => x as any;

const mockRouter = {
  url: '/configurations',
  events: EMPTY,
  navigate: vi.fn().mockResolvedValue(true),
};

const mockUserService = { role: vi.fn((): string | null => null) };

const mockAuditLogSvc = {
  loading: signal(false).asReadonly(),
  loadAuditLogs: vi.fn().mockResolvedValue(undefined),
  refresh: vi.fn().mockResolvedValue(undefined),
};

const mockRoleManagementActions = {
  showAddUserModal: signal(false).asReadonly(),
  open: vi.fn(),
  close: vi.fn(),
};

const mockBonusConfigActions = {
  saving: signal(false).asReadonly(),
  hasChanges: signal(false).asReadonly(),
  editing: signal(false).asReadonly(),
  saveCounter: signal(0).asReadonly(),
  cancelCounter: signal(0).asReadonly(),
  requestSave: vi.fn(),
  requestCancel: vi.fn(),
};

describe('ConfigurationsShellComponent', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUserService.role.mockReturnValue(null);
    mockAuditLogSvc.loading = signal(false).asReadonly();
    mockBonusConfigActions.saving = signal(false).asReadonly();
    mockBonusConfigActions.hasChanges = signal(false).asReadonly();
    mockBonusConfigActions.editing = signal(false).asReadonly();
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

    it('canAccessAuditLog is true for Finance (audit log tab is now visible to all management roles)', () => {
      mockUserService.role.mockReturnValue(UserRole.Finance);
      const fixture = TestBed.createComponent(ConfigurationsShellComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).canAccessAuditLog()).toBe(true);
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

  describe('role-based computeds — Delivery Coach', () => {
    it('canCreateFramework is false — Delivery Coach can view frameworks but not create them', () => {
      mockUserService.role.mockReturnValue(UserRole.DeliveryCoach);
      const fixture = TestBed.createComponent(ConfigurationsShellComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).canCreateFramework()).toBe(false);
      expect(asAny(fixture.componentInstance).canAccessScoringFrameworks()).toBe(true);
    });

    it('canCreateFramework is true for Admin', () => {
      mockUserService.role.mockReturnValue(UserRole.Admin);
      const fixture = TestBed.createComponent(ConfigurationsShellComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).canCreateFramework()).toBe(true);
    });

    it('canSeeBonusTab is false — Delivery Coach no longer sees the Bonus tab', () => {
      mockUserService.role.mockReturnValue(UserRole.DeliveryCoach);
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

  describe('hasVisibleTabs', () => {
    it('is true for Finance, who can see the Audit Log tab', () => {
      mockUserService.role.mockReturnValue(UserRole.Finance);
      const fixture = TestBed.createComponent(ConfigurationsShellComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).hasVisibleTabs()).toBe(true);
    });

    it('is true for a role with at least one visible tab', () => {
      mockUserService.role.mockReturnValue(UserRole.Admin);
      const fixture = TestBed.createComponent(ConfigurationsShellComponent);
      fixture.detectChanges();
      expect(asAny(fixture.componentInstance).hasVisibleTabs()).toBe(true);
    });
  });

  describe('onRefreshAuditLog()', () => {
    it('calls auditLogSvc.refresh() to re-run the last input', () => {
      const fixture = TestBed.createComponent(ConfigurationsShellComponent);
      fixture.detectChanges();
      asAny(fixture.componentInstance).onRefreshAuditLog();
      expect(mockAuditLogSvc.refresh).toHaveBeenCalledOnce();
    });
  });

  const configureReal = async (url: string) => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'configurations',
            component: ConfigurationsShellComponent,
            children: [{ path: '**', children: [] }],
          },
        ]),
        { provide: UserService, useValue: mockUserService },
        { provide: AuditLogService, useValue: mockAuditLogSvc },
        { provide: RoleManagementActionsService, useValue: mockRoleManagementActions },
        { provide: BonusConfigurationActionsService, useValue: mockBonusConfigActions },
      ],
    });
    const harness = await RouterTestingHarness.create(url);
    const routeDebugElement = harness.routeDebugElement!;
    return {
      nativeElement: routeDebugElement.nativeElement as HTMLElement,
      componentInstance: routeDebugElement.componentInstance as ConfigurationsShellComponent,
      detectChanges: () => harness.detectChanges(),
    };
  };

  describe('rendered template — /configurations (no tab-specific header action)', () => {
    const setup = async () => {
      const harness = await configureReal('/configurations');
      return harness;
    };

    it('renders the page heading', async () => {
      const fixture = await setup();
      const heading = fixture.nativeElement.querySelector('h1');
      expect(heading?.textContent?.trim()).toBe('Configurations');
    });

    it('renders the tab nav with a tab per visible CONFIGURATION_TABS entry', async () => {
      const fixture = await setup();
      const tabLinks = fixture.nativeElement.querySelectorAll('auts-tab-nav a');
      const tabs = asAny(fixture.componentInstance).tabs();
      const visibleCount = tabs.filter((t: { visible?: boolean }) => t.visible !== false).length;
      expect(tabLinks.length).toBe(visibleCount);
    });

    it('renders the router-outlet', async () => {
      const fixture = await setup();
      expect(fixture.nativeElement.querySelector('router-outlet')).toBeTruthy();
    });

    it('renders the tab bar for Finance, who can see the Audit Log tab', async () => {
      mockUserService.role.mockReturnValue(UserRole.Finance);
      const fixture = await setup();
      expect(fixture.nativeElement.querySelector('auts-tab-nav')).toBeTruthy();
    });

    it('does not render the scoring-frameworks header actions', async () => {
      const fixture = await setup();
      expect(fixture.nativeElement.textContent).not.toContain('Global metrics');
      expect(fixture.nativeElement.textContent).not.toContain('New scoring framework');
    });

    it('does not render the Add User button', async () => {
      const fixture = await setup();
      expect(fixture.nativeElement.textContent).not.toContain('Add User');
    });

    it('does not render the Refresh button', async () => {
      const fixture = await setup();
      expect(fixture.nativeElement.textContent).not.toContain('Refresh');
    });

    it('does not render the bonus configuration Save/Cancel actions', async () => {
      const fixture = await setup();
      expect(fixture.nativeElement.textContent).not.toContain('Save changes');
      expect(fixture.nativeElement.textContent).not.toContain('Cancel');
    });
  });

  describe('rendered template — /configurations/scoring-frameworks', () => {
    const setup = async (role: string | null = null) => {
      mockUserService.role.mockReturnValue(role);
      const harness = await configureReal('/configurations/scoring-frameworks');
      return harness;
    };

    it('renders the "Global metrics" button', async () => {
      const fixture = await setup();
      expect(fixture.nativeElement.textContent).toContain('Global metrics');
    });

    it('hides "New scoring framework" for a non-admin/delivery-coach role', async () => {
      const fixture = await setup(UserRole.StaffingTeam);
      expect(fixture.nativeElement.textContent).not.toContain('New scoring framework');
    });

    it('shows "New scoring framework" for an admin role', async () => {
      const fixture = await setup(UserRole.Admin);
      expect(fixture.nativeElement.textContent).toContain('New scoring framework');
    });

    it('highlights the Scoring Frameworks tab as active', async () => {
      const fixture = await setup(UserRole.Admin);
      fixture.detectChanges();
      const activeLink = Array.from(fixture.nativeElement.querySelectorAll('auts-tab-nav a')).find(
        (a) => (a as HTMLAnchorElement).classList.contains('text-tab-active'),
      ) as HTMLAnchorElement | undefined;
      expect(activeLink?.textContent?.trim()).toBe('Scoring Frameworks');
    });
  });

  describe('rendered template — /configurations/role-management', () => {
    const setup = async (role: string | null) => {
      mockUserService.role.mockReturnValue(role);
      const harness = await configureReal('/configurations/role-management');
      return harness;
    };

    it('does not render "Add User" when the user is not an admin', async () => {
      const fixture = await setup(UserRole.StaffingTeam);
      expect(fixture.nativeElement.textContent).not.toContain('Add User');
    });

    it('renders "Add User" when the user is an admin', async () => {
      const fixture = await setup(UserRole.Admin);
      expect(fixture.nativeElement.textContent).toContain('Add User');
    });

    it('clicking "Add User" invokes roleManagementActions.open()', async () => {
      const fixture = await setup(UserRole.Admin);
      const button = Array.from(fixture.nativeElement.querySelectorAll('auts-button')).find(
        (el) => (el as HTMLElement).textContent?.trim() === 'Add User',
      ) as HTMLElement;
      button.querySelector('button')?.dispatchEvent(new Event('click'));
      fixture.detectChanges();
      expect(mockRoleManagementActions.open).toHaveBeenCalled();
    });
  });

  describe('rendered template — /configurations/audit-log', () => {
    const setup = async () => {
      const harness = await configureReal('/configurations/audit-log');
      return harness;
    };

    it('renders the "Refresh" button', async () => {
      const fixture = await setup();
      expect(fixture.nativeElement.textContent).toContain('Refresh');
    });

    it('disables "Refresh" while audit log is loading', async () => {
      mockAuditLogSvc.loading = signal(true).asReadonly();
      const fixture = await setup();
      const button = Array.from(fixture.nativeElement.querySelectorAll('auts-button')).find(
        (el) => (el as HTMLElement).textContent?.trim() === 'Refresh',
      ) as HTMLElement;
      expect(button.querySelector('button')?.disabled).toBe(true);
    });

    it('clicking "Refresh" invokes onRefreshAuditLog', async () => {
      const fixture = await setup();
      const button = Array.from(fixture.nativeElement.querySelectorAll('auts-button')).find(
        (el) => (el as HTMLElement).textContent?.trim() === 'Refresh',
      ) as HTMLElement;
      button.querySelector('button')?.dispatchEvent(new Event('click'));
      fixture.detectChanges();
      expect(mockAuditLogSvc.refresh).toHaveBeenCalled();
    });
  });

  describe('rendered template — /configurations/bonus-configuration', () => {
    const setup = async () => {
      const harness = await configureReal('/configurations/bonus-configuration');
      return harness;
    };

    it('does not render Save/Cancel actions when the user cannot edit bonus config', async () => {
      mockUserService.role.mockReturnValue(null);
      const fixture = await setup();
      expect(fixture.nativeElement.textContent).not.toContain('Save changes');
    });

    it('does not render Save/Cancel actions until edit mode is active', async () => {
      mockUserService.role.mockReturnValue(UserRole.Admin);
      const fixture = await setup();
      expect(fixture.nativeElement.textContent).not.toContain('Save changes');
      expect(fixture.nativeElement.textContent).not.toContain('Cancel');
    });

    it('renders Save/Cancel actions once the user is editing bonus config', async () => {
      mockUserService.role.mockReturnValue(UserRole.Admin);
      mockBonusConfigActions.editing = signal(true).asReadonly();
      const fixture = await setup();
      expect(fixture.nativeElement.textContent).toContain('Save changes');
      expect(fixture.nativeElement.textContent).toContain('Cancel');
    });

    it('disables Save/Cancel while saving', async () => {
      mockUserService.role.mockReturnValue(UserRole.Admin);
      mockBonusConfigActions.editing = signal(true).asReadonly();
      mockBonusConfigActions.saving = signal(true).asReadonly();
      const fixture = await setup();
      const saveButton = Array.from(fixture.nativeElement.querySelectorAll('auts-button')).find(
        (el) => (el as HTMLElement).textContent?.trim() === 'Save changes',
      ) as HTMLElement;
      const cancelButton = Array.from(fixture.nativeElement.querySelectorAll('auts-button')).find(
        (el) => (el as HTMLElement).textContent?.trim() === 'Cancel',
      ) as HTMLElement;
      expect(saveButton.querySelector('button')?.disabled).toBe(true);
      expect(cancelButton.querySelector('button')?.disabled).toBe(true);
    });

    it('keeps Cancel enabled even when there are no changes to save', async () => {
      mockUserService.role.mockReturnValue(UserRole.Admin);
      mockBonusConfigActions.editing = signal(true).asReadonly();
      mockBonusConfigActions.hasChanges = signal(false).asReadonly();
      const fixture = await setup();
      const cancelButton = Array.from(fixture.nativeElement.querySelectorAll('auts-button')).find(
        (el) => (el as HTMLElement).textContent?.trim() === 'Cancel',
      ) as HTMLElement;
      expect(cancelButton.querySelector('button')?.disabled).toBe(false);
    });

    it('clicking "Save changes" invokes bonusConfigActions.requestSave()', async () => {
      mockUserService.role.mockReturnValue(UserRole.Admin);
      mockBonusConfigActions.editing = signal(true).asReadonly();
      mockBonusConfigActions.hasChanges = signal(true).asReadonly();
      const fixture = await setup();
      const saveButton = Array.from(fixture.nativeElement.querySelectorAll('auts-button')).find(
        (el) => (el as HTMLElement).textContent?.trim() === 'Save changes',
      ) as HTMLElement;
      saveButton.querySelector('button')?.dispatchEvent(new Event('click'));
      fixture.detectChanges();
      expect(mockBonusConfigActions.requestSave).toHaveBeenCalled();
    });

    it('clicking "Cancel" invokes bonusConfigActions.requestCancel()', async () => {
      mockUserService.role.mockReturnValue(UserRole.Admin);
      mockBonusConfigActions.editing = signal(true).asReadonly();
      mockBonusConfigActions.hasChanges = signal(true).asReadonly();
      const fixture = await setup();
      const cancelButton = Array.from(fixture.nativeElement.querySelectorAll('auts-button')).find(
        (el) => (el as HTMLElement).textContent?.trim() === 'Cancel',
      ) as HTMLElement;
      cancelButton.querySelector('button')?.dispatchEvent(new Event('click'));
      fixture.detectChanges();
      expect(mockBonusConfigActions.requestCancel).toHaveBeenCalled();
    });
  });
});
