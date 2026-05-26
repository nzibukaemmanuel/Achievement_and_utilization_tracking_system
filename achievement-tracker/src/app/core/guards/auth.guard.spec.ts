import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree } from '@angular/router';
import { firstValueFrom, isObservable, Observable, of } from 'rxjs';
import { authGuard } from './auth.guard';
import { AuthService } from '@core/services/auth/auth.service';

describe( 'authGuard', () => {
  let authStub: {
    isAuthenticated: boolean;
    refresh: ReturnType<typeof vi.fn>;
    login: ReturnType<typeof vi.fn>;
  };

  const route = {} as ActivatedRouteSnapshot;
  const state = {} as RouterStateSnapshot;

  beforeEach( () => {
    authStub = {
      isAuthenticated: false,
      refresh: vi.fn(),
      login: vi.fn(),
    };
    TestBed.configureTestingModule( {
      providers: [ { provide: AuthService, useValue: authStub } ],
    } );
  } );

  it( 'returns true synchronously when already authenticated', () => {
    authStub.isAuthenticated = true;
    const result = TestBed.runInInjectionContext( () => authGuard( route, state ) );
    expect( result ).toBe( true );
    expect( authStub.refresh ).not.toHaveBeenCalled();
  } );

  it( 'returns true after a successful refresh', async () => {
    authStub.refresh.mockReturnValue( of( true ) );
    const result$ = TestBed.runInInjectionContext( () => authGuard( route, state ) );
    expect( isObservable( result$ ) ).toBe( true );
    await expect( firstValueFrom( result$ as Observable<boolean> ) ).resolves.toBe( true );
    expect( authStub.login ).not.toHaveBeenCalled();
  } );

  it( 'redirects to /login when refresh fails', async () => {
    authStub.refresh.mockReturnValue( of( false ) );
    const result$ = TestBed.runInInjectionContext( () => authGuard( route, state ) );
    const result = await firstValueFrom( result$ as Observable<UrlTree | boolean> );
    expect( result ).toBeInstanceOf( UrlTree );
    expect( ( result as UrlTree ).toString() ).toBe( '/login' );
    expect( authStub.login ).not.toHaveBeenCalled();
  } );
} );
