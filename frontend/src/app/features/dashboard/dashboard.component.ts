import { DatePipe, UpperCasePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { AdminStats, Task } from '../../shared/models/task.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, DatePipe, UpperCasePipe],
  template: `
    <div class="page-header">
      <div>
        <h1>Dashboard</h1>
        @if (authService.currentUser(); as user) {
          <p class="page-subtitle">Welcome back, {{ user.name }}</p>
        }
      </div>
      <div class="header-actions">
        <a routerLink="/tasks" class="btn btn-primary">Manage Tasks</a>
        @if (authService.isAdmin()) {
          <a routerLink="/admin" class="btn btn-outline">Open Admin Panel</a>
        }
      </div>
    </div>

    @if (authService.currentUser(); as user) {
      <div class="stats-grid">
        <div class="card stat-card">
          <div class="stat-label">User ID</div>
          <div class="stat-value">#{{ user.id }}</div>
          <div class="stat-meta">{{ user.email }}</div>
        </div>

        <div class="card stat-card">
          <div class="stat-label">Assigned Role</div>
          <div class="stat-value">
            <span class="role-badge role-badge-lg" [class.role-admin]="user.role === 'admin'">
              {{ user.role | uppercase }}
            </span>
          </div>
          <div class="stat-meta">
            {{ user.role === 'admin' ? 'Full system access' : 'Own tasks & profile only' }}
          </div>
        </div>

        <div class="card stat-card">
          <div class="stat-label">Authentication Status</div>
          <div class="stat-value status-active">Authenticated (JWT)</div>
          <div class="stat-meta">
            @if (tokenExpiresAt(); as exp) {
              Expires: {{ exp | date: 'medium' }}
            } @else {
              Active Bearer session
            }
          </div>
        </div>

        <div class="card stat-card">
          <div class="stat-label">
            {{ authService.isAdmin() ? 'Total System Tasks' : 'Your Tasks' }}
          </div>
          <div class="stat-value">{{ loadingTasks() ? '...' : tasks().length }}</div>
          <div class="stat-meta">
            {{ authService.isAdmin() ? 'Across all users' : 'Scoped to your account' }}
          </div>
        </div>
      </div>

      <div class="dashboard-grid">
        <section class="card">
          <h2>Permitted Actions ({{ user.role }})</h2>
          <ul class="permission-list">
            <li>Create new tasks and track status (Pending, In Progress, Completed)</li>
            <li>
              {{
                user.role === 'admin'
                  ? 'View, update, and delete tasks created by ANY user'
                  : 'View, update, and delete only your own tasks'
              }}
            </li>
            <li>View your authenticated user profile via <code>GET /api/auth/me</code></li>
            @if (user.role === 'admin') {
              <li class="perm-admin">View all registered users (<code>GET /api/admin/users</code>)</li>
              <li class="perm-admin">Promote or demote user roles (<code>PATCH /api/admin/users/:id/role</code>)</li>
              <li class="perm-admin">View system-wide statistics (<code>GET /api/admin/stats</code>)</li>
            } @else {
              <li class="perm-denied">Admin Panel &amp; user management (Restricted: 403 Forbidden)</li>
            }
          </ul>
        </section>

        @if (authService.isAdmin() && adminStats(); as stats) {
          <section class="card">
            <h2>System Overview (Admin)</h2>
            <div class="mini-stats">
              <div class="mini-stat">
                <span>Total Users</span>
                <strong>{{ stats.totalUsers }}</strong>
              </div>
              <div class="mini-stat">
                <span>Pending</span>
                <strong>{{ stats.tasksByStatus.Pending }}</strong>
              </div>
              <div class="mini-stat">
                <span>In Progress</span>
                <strong>{{ stats.tasksByStatus['In Progress'] }}</strong>
              </div>
              <div class="mini-stat">
                <span>Completed</span>
                <strong>{{ stats.tasksByStatus.Completed }}</strong>
              </div>
            </div>
          </section>
        } @else {
          <section class="card">
            <h2>Recent Tasks</h2>
            @if (loadingTasks()) {
              <p class="muted">Loading tasks...</p>
            } @else if (tasks().length === 0) {
              <p class="muted">No tasks yet. <a routerLink="/tasks">Create your first task</a>.</p>
            } @else {
              <ul class="recent-list">
                @for (task of tasks().slice(0, 5); track task.id) {
                  <li>
                    <span class="recent-title">{{ task.title }}</span>
                    <span class="status-pill" [attr.data-status]="task.status">
                      {{ task.status }}
                    </span>
                  </li>
                }
              </ul>
            }
          </section>
        }
      </div>
    }
  `,
})
export class DashboardComponent implements OnInit {
  readonly authService = inject(AuthService);
  private readonly apiService = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  readonly tasks = signal<Task[]>([]);
  readonly adminStats = signal<AdminStats | null>(null);
  readonly loadingTasks = signal(true);
  readonly tokenExpiresAt = signal<Date | null>(null);

  ngOnInit(): void {
    this.tokenExpiresAt.set(this.authService.getTokenExpiration());

    this.apiService
      .getTasks()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.tasks.set(res.tasks);
          this.loadingTasks.set(false);
        },
        error: () => {
          this.loadingTasks.set(false);
        },
      });

    if (this.authService.isAdmin()) {
      this.apiService
        .getAdminStats()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (res) => this.adminStats.set(res.stats),
        });
    }
  }
}
