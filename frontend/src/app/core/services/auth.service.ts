import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  LoginRequest,
  LoginResponse,
  ProfileResponse,
  RegisterRequest,
  RegisterResponse,
  User,
  UserRole,
} from '../../shared/models/user.model';

const TOKEN_STORAGE_KEY = 'stm_auth_token';
const USER_STORAGE_KEY = 'stm_auth_user';

interface JwtPayload {
  sub: number;
  email: string;
  role: UserRole;
  exp?: number;
  iat?: number;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly currentUserSignal = signal<User | null>(this.loadStoredUser());

  readonly currentUser = this.currentUserSignal.asReadonly();
  readonly isAuthenticated = computed(() => {
    const user = this.currentUserSignal();
    const token = this.getToken();
    return Boolean(user && token && !this.isTokenExpired(token));
  });
  readonly isAdmin = computed(() => this.currentUserSignal()?.role === 'admin');

  register(payload: RegisterRequest): Observable<RegisterResponse> {
    return this.http.post<RegisterResponse>(`${environment.apiUrl}/auth/register`, payload);
  }

  login(payload: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, payload).pipe(
      tap((res) => {
        this.persistSession(res.token, res.user);
      })
    );
  }

  fetchProfile(): Observable<ProfileResponse> {
    return this.http.get<ProfileResponse>(`${environment.apiUrl}/auth/me`).pipe(
      tap((res) => {
        this.currentUserSignal.set(res.user);
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(res.user));
      })
    );
  }

  logout(redirectToLogin = true): void {
    this.clearSession();
    if (redirectToLogin) {
      void this.router.navigate(['/login']);
    }
  }

  clearSession(): void {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    this.currentUserSignal.set(null);
  }

  getToken(): string | null {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  }

  hasRole(allowedRoles: UserRole[]): boolean {
    const user = this.currentUserSignal();
    return Boolean(user && allowedRoles.includes(user.role));
  }

  getTokenExpiration(): Date | null {
    const token = this.getToken();
    if (!token) {
      return null;
    }
    const payload = this.decodeJwtPayload(token);
    if (!payload?.exp) {
      return null;
    }
    return new Date(payload.exp * 1000);
  }

  isTokenExpired(token: string | null = this.getToken()): boolean {
    if (!token) {
      return true;
    }
    const payload = this.decodeJwtPayload(token);
    if (!payload) {
      return true;
    }
    if (!payload.exp) {
      return false;
    }
    return Date.now() >= payload.exp * 1000;
  }

  private persistSession(token: string, user: User): void {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    this.currentUserSignal.set(user);
  }

  private loadStoredUser(): User | null {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    const rawUser = localStorage.getItem(USER_STORAGE_KEY);
    if (!token || !rawUser || this.isTokenExpired(token)) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      return null;
    }
    try {
      return JSON.parse(rawUser) as User;
    } catch {
      return null;
    }
  }

  private decodeJwtPayload(token: string): JwtPayload | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        return null;
      }
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
      const json = atob(padded);
      return JSON.parse(json) as JwtPayload;
    } catch {
      return null;
    }
  }
}
