import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Component } from '@angular/core';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { authInterceptor } from '../interceptors/auth.interceptor';
import { ApiService } from '../services/api.service';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';
import { authGuard, guestGuard } from './auth.guard';
import { roleGuard } from './role.guard';

function makeFakeJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.signature`;
}

@Component({ standalone: true, template: '' })
class DummyComponent {}

describe('Guards, Interceptor & NotificationService', () => {
  let router: Router;
  let httpMock: HttpTestingController;
  let apiService: ApiService;
  let authService: AuthService;
  let notifications: NotificationService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'login', component: DummyComponent }]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    router = TestBed.inject(Router);
    httpMock = TestBed.inject(HttpTestingController);
    apiService = TestBed.inject(ApiService);
    authService = TestBed.inject(AuthService);
    notifications = TestBed.inject(NotificationService);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('authGuard redirects unauthenticated users to /login with returnUrl', () => {
    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, { url: '/tasks' } as RouterStateSnapshot)
    );
    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/login?returnUrl=%2Ftasks');
  });

  it('guestGuard allows unauthenticated users and redirects authenticated users', () => {
    const allowed = TestBed.runInInjectionContext(() =>
      guestGuard({} as ActivatedRouteSnapshot, { url: '/login' } as RouterStateSnapshot)
    );
    expect(allowed).toBe(true);

    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    const token = makeFakeJwt({ sub: 1, email: 'admin@example.com', role: 'admin', exp: futureExp });
    localStorage.setItem('stm_auth_token', token);
    localStorage.setItem(
      'stm_auth_user',
      JSON.stringify({
        id: 1,
        name: 'Admin',
        email: 'admin@example.com',
        role: 'admin',
        createdAt: '2026-12-14T10:00:00.000Z',
      })
    );
    // Re-create AuthService via fresh TestBed or verify roleGuard with stored session
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] });
    const freshRouter = TestBed.inject(Router);
    const redirected = TestBed.runInInjectionContext(() =>
      guestGuard({} as ActivatedRouteSnapshot, { url: '/login' } as RouterStateSnapshot)
    );
    expect(freshRouter.serializeUrl(redirected as UrlTree)).toBe('/dashboard');
  });

  it('roleGuard blocks user role from admin route and redirects to /unauthorized', () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    const token = makeFakeJwt({ sub: 2, email: 'user@example.com', role: 'user', exp: futureExp });
    localStorage.setItem('stm_auth_token', token);
    localStorage.setItem(
      'stm_auth_user',
      JSON.stringify({
        id: 2,
        name: 'User',
        email: 'user@example.com',
        role: 'user',
        createdAt: '2026-12-14T10:00:00.000Z',
      })
    );

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] });
    const freshRouter = TestBed.inject(Router);

    const result = TestBed.runInInjectionContext(() =>
      roleGuard(
        { data: { roles: ['admin'] } } as unknown as ActivatedRouteSnapshot,
        { url: '/admin' } as RouterStateSnapshot
      )
    );
    expect(freshRouter.serializeUrl(result as UrlTree)).toBe('/unauthorized');
  });

  it('authInterceptor clears session on 401 and shows notification on 403', () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    const token = makeFakeJwt({ sub: 2, email: 'user@example.com', role: 'user', exp: futureExp });
    localStorage.setItem('stm_auth_token', token);

    apiService.getAdminUsers().subscribe({
      error: (err) => expect(err.status).toBe(403),
    });
    const req403 = httpMock.expectOne(`${environment.apiUrl}/admin/users`);
    req403.flush({ error: { code: 'FORBIDDEN', message: 'Forbidden' } }, { status: 403, statusText: 'Forbidden' });
    expect(notifications.notifications().some((n) => n.type === 'error')).toBe(true);

    apiService.getTasks().subscribe({
      error: (err) => expect(err.status).toBe(401),
    });
    const req401 = httpMock.expectOne(`${environment.apiUrl}/tasks`);
    req401.flush({ error: { code: 'UNAUTHORIZED', message: 'Expired' } }, { status: 401, statusText: 'Unauthorized' });
    expect(authService.getToken()).toBeNull();
  });
});
