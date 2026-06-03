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

  it('shows element when role is empty (loading state)', () => {
    const fixture = setup();
    expect(fixture.nativeElement.querySelector('#admin-block')).toBeTruthy();
  });

  it('shows element when user has the required role', () => {
    mockRole.set('ADMIN');
    const fixture = setup();
    expect(fixture.nativeElement.querySelector('#admin-block')).toBeTruthy();
  });

  it('hides element when user does not have the required role', () => {
    mockRole.set('HR');
    const fixture = setup();
    expect(fixture.nativeElement.querySelector('#admin-block')).toBeFalsy();
  });

  it('reacts to role changes', () => {
    const fixture = setup();
    mockRole.set('HR');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#admin-block')).toBeFalsy();

    mockRole.set('ADMIN');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#admin-block')).toBeTruthy();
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
