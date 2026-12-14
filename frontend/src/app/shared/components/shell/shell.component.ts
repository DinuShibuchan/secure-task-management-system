import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="app-layout" [class.sidebar-open]="mobileMenuOpen()">
      <aside class="sidebar">
        <div class="sidebar-brand">
          <div class="brand-mark">TM</div>
          <div>
            <div class="brand-title">TaskManager</div>
            <div class="brand-sub">RBAC &amp; Auth Portal</div>
          </div>
        </div>

        <nav class="sidebar-nav" aria-label="Main navigation">
          <a
            routerLink="/dashboard"
            routerLinkActive="active"
            class="nav-item"
            (click)="closeMobileMenu()"
          >
            Dashboard
          </a>
          <a
            routerLink="/tasks"
            routerLinkActive="active"
            class="nav-item"
            (click)="closeMobileMenu()"
          >
            Tasks
          </a>
          <a
            routerLink="/profile"
            routerLinkActive="active"
            class="nav-item"
            (click)="closeMobileMenu()"
          >
            Profile
          </a>
          @if (authService.isAdmin()) {
            <a
              routerLink="/admin"
              routerLinkActive="active"
              class="nav-item nav-item-admin"
              (click)="closeMobileMenu()"
            >
              Admin Panel
            </a>
          }
        </nav>

        <div class="sidebar-footer">
          @if (authService.currentUser(); as user) {
            <div class="user-pill">
              <div class="user-pill-name">{{ user.name }}</div>
              <div class="user-pill-meta">
                <span>{{ user.email }}</span>
                <span class="role-badge" [class.role-admin]="user.role === 'admin'">
                  {{ user.role }}
                </span>
              </div>
            </div>
          }
          <button type="button" class="btn btn-outline btn-full" (click)="logout()">
            Log Out
          </button>
        </div>
      </aside>

      @if (mobileMenuOpen()) {
        <div class="sidebar-backdrop" (click)="closeMobileMenu()"></div>
      }

      <div class="main-area">
        <header class="topbar">
          <button
            type="button"
            class="menu-toggle"
            aria-label="Toggle navigation menu"
            (click)="toggleMobileMenu()"
          >
            &#9776;
          </button>
          <div class="topbar-status">
            <span class="status-dot"></span>
            <span>Authenticated</span>
          </div>
          @if (authService.currentUser(); as user) {
            <div class="topbar-user">
              <span class="role-badge" [class.role-admin]="user.role === 'admin'">
                {{ user.role }}
              </span>
              <span class="topbar-name">{{ user.name }}</span>
            </div>
          }
        </header>

        <main class="page-content">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class ShellComponent {
  readonly authService = inject(AuthService);
  private readonly notifications = inject(NotificationService);
  readonly mobileMenuOpen = signal(false);

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((v) => !v);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  logout(): void {
    this.authService.logout(true);
    this.notifications.info('You have been logged out.');
  }
}
