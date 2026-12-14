import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { authInterceptor } from '../interceptors/auth.interceptor';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';

function makeFakeJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.signature`;
}

describe('AuthService & authInterceptor', () => {
  let authService: AuthService;
  let apiService: ApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    authService = TestBed.inject(AuthService);
    apiService = TestBed.inject(ApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('stores JWT and user on login and clears them on logout', () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    const token = makeFakeJwt({ sub: 2, email: 'alice@example.com', role: 'user', exp: futureExp });

    authService.login({ email: 'alice@example.com', password: 'Password123!' }).subscribe((res) => {
      expect(res.token).toBe(token);
      expect(authService.isAuthenticated()).toBe(true);
      expect(authService.isAdmin()).toBe(false);
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    req.flush({
      message: 'Login successful',
      token,
      user: {
        id: 2,
        name: 'Alice',
        email: 'alice@example.com',
        role: 'user',
        createdAt: '2026-12-14T10:00:00.000Z',
      },
    });

    expect(authService.getToken()).toBe(token);
    authService.logout(false);
    expect(authService.isAuthenticated()).toBe(false);
    expect(authService.getToken()).toBeNull();
  });

  it('attaches Bearer token to protected API requests via interceptor', () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    const token = makeFakeJwt({ sub: 1, email: 'admin@example.com', role: 'admin', exp: futureExp });
    localStorage.setItem('stm_auth_token', token);

    apiService.getTasks().subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/tasks`);
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
    req.flush({ tasks: [] });
  });

  it('detects expired JWT tokens', () => {
    const pastExp = Math.floor(Date.now() / 1000) - 60;
    const expiredToken = makeFakeJwt({ sub: 2, email: 'alice@example.com', role: 'user', exp: pastExp });
    expect(authService.isTokenExpired(expiredToken)).toBe(true);
  });
});
