import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HasRoleDirective } from './has-role.directive';
import { UserService } from '@core/services/user/user.service';

const mockRole = signal('');
const mockUserService = { role: mockRole };

@Component({
  template: `
    <div *autsHasRole="['ADMIN']" id="admin-block">Admin Only</div>
    <div *autsHasRole="['ADMIN', 'DELIVERY_COACH']" id="multi-block">Multi Role</div>
    <div *autsHasRole="['FINANCE']" id="finance-block">Finance Only</div>
    <div *autsHasRole="['ADMIN', 'DELIVERY_COACH', 'STAFFING_TEAM']" id="three-block">
      Three Roles
    </div>
  `,
  imports: [HasRoleDirective],
  standalone: true,
})
class TestHostComponent {}

describe('HasRoleDirective', () => {
  const setup = () => {
    TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [{ provide: UserService, useValue: mockUserService }],
    });
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => mockRole.set(''));

  // ── loading state (empty role) ────────────────────────────────────────────

  it('shows element when role is empty (loading state)', () => {
    const fixture = setup();
    expect(fixture.nativeElement.querySelector('#admin-block')).toBeTruthy();
  });

  it('shows all blocks when role is empty', () => {
    const fixture = setup();
    expect(fixture.nativeElement.querySelector('#multi-block')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('#finance-block')).toBeTruthy();
  });

  // ── ADMIN role ────────────────────────────────────────────────────────────

  it('shows admin-block when user has ADMIN role', () => {
    mockRole.set('ADMIN');
    const fixture = setup();
    expect(fixture.nativeElement.querySelector('#admin-block')).toBeTruthy();
  });

  it('shows multi-block when user has ADMIN role', () => {
    mockRole.set('ADMIN');
    const fixture = setup();
    expect(fixture.nativeElement.querySelector('#multi-block')).toBeTruthy();
  });

  it('hides finance-block when user is ADMIN (not in FINANCE_ONLY)', () => {
    mockRole.set('ADMIN');
    const fixture = setup();
    expect(fixture.nativeElement.querySelector('#finance-block')).toBeFalsy();
  });

  // ── DELIVERY_COACH role ───────────────────────────────────────────────────

  it('hides admin-block when user is DELIVERY_COACH', () => {
    mockRole.set('DELIVERY_COACH');
    const fixture = setup();
    expect(fixture.nativeElement.querySelector('#admin-block')).toBeFalsy();
  });

  it('shows multi-block when user is DELIVERY_COACH', () => {
    mockRole.set('DELIVERY_COACH');
    const fixture = setup();
    expect(fixture.nativeElement.querySelector('#multi-block')).toBeTruthy();
  });

  // ── HR role ───────────────────────────────────────────────────────────────

  it('hides admin-block when user does not have the required role', () => {
    mockRole.set('HR');
    const fixture = setup();
    expect(fixture.nativeElement.querySelector('#admin-block')).toBeFalsy();
  });

  it('hides multi-block when user is HR', () => {
    mockRole.set('HR');
    const fixture = setup();
    expect(fixture.nativeElement.querySelector('#multi-block')).toBeFalsy();
  });

  it('hides finance-block when user is HR', () => {
    mockRole.set('HR');
    const fixture = setup();
    expect(fixture.nativeElement.querySelector('#finance-block')).toBeFalsy();
  });

  // ── FINANCE role ──────────────────────────────────────────────────────────

  it('shows finance-block when user is FINANCE', () => {
    mockRole.set('FINANCE');
    const fixture = setup();
    expect(fixture.nativeElement.querySelector('#finance-block')).toBeTruthy();
  });

  it('hides admin-block when user is FINANCE', () => {
    mockRole.set('FINANCE');
    const fixture = setup();
    expect(fixture.nativeElement.querySelector('#admin-block')).toBeFalsy();
  });

  // ── STAFFING_TEAM role ────────────────────────────────────────────────────

  it('shows three-block when user is STAFFING_TEAM', () => {
    mockRole.set('STAFFING_TEAM');
    const fixture = setup();
    expect(fixture.nativeElement.querySelector('#three-block')).toBeTruthy();
  });

  it('hides admin-block when user is STAFFING_TEAM', () => {
    mockRole.set('STAFFING_TEAM');
    const fixture = setup();
    expect(fixture.nativeElement.querySelector('#admin-block')).toBeFalsy();
  });

  // ── reactivity ────────────────────────────────────────────────────────────

  it('reacts to role changes — shows block after role upgrade', () => {
    const fixture = setup();
    mockRole.set('HR');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#admin-block')).toBeFalsy();

    mockRole.set('ADMIN');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#admin-block')).toBeTruthy();
  });

  it('reacts to role changes — hides block after role downgrade', () => {
    mockRole.set('DELIVERY_COACH');
    const fixture = setup();
    expect(fixture.nativeElement.querySelector('#multi-block')).toBeTruthy();

    mockRole.set('HR');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#multi-block')).toBeFalsy();
  });

  it('shows multi-role block when user has one of the allowed roles', () => {
    mockRole.set('DELIVERY_COACH');
    const fixture = setup();
    expect(fixture.nativeElement.querySelector('#multi-block')).toBeTruthy();
  });

  it('hides multi-role block when user has none of the allowed roles', () => {
    mockRole.set('FINANCE');
    const fixture = setup();
    expect(fixture.nativeElement.querySelector('#multi-block')).toBeFalsy();
  });
});
