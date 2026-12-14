import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { extractApiErrorMessage } from '../../shared/models/api-error.model';
import { AdminStats } from '../../shared/models/task.model';
import { User, UserRole } from '../../shared/models/user.model';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [DatePipe],
  template: `
    <div class="page-header">
      <div>
        <h1>Admin Panel</h1>
        <p class="page-subtitle">Role-restricted management console (Admin only)</p>
      </div>
      <button type="button" class="btn btn-outline" (click)="loadAll()">Refresh</button>
    </div>

    @if (errorMessage()) {
      <div class="alert alert-error" role="alert">{{ errorMessage() }}</div>
    }

    @if (stats(); as s) {
      <div class="stats-grid">
        <div class="card stat-card">
          <div class="stat-label">Total Users</div>
          <div class="stat-value">{{ s.totalUsers }}</div>
        </div>
        <div class="card stat-card">
          <div class="stat-label">Total Tasks</div>
          <div class="stat-value">{{ s.totalTasks }}</div>
        </div>
        <div class="card stat-card">
          <div class="stat-label">In Progress</div>
          <div class="stat-value">{{ s.tasksByStatus['In Progress'] }}</div>
        </div>
        <div class="card stat-card">
          <div class="stat-label">Completed</div>
          <div class="stat-value">{{ s.tasksByStatus.Completed }}</div>
        </div>
      </div>
    }

    <section class="card">
      <h2>Registered Users ({{ users().length }})</h2>

      @if (loading()) {
        <p class="muted">Loading users...</p>
      } @else {
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (user of users(); track user.id) {
                <tr>
                  <td>#{{ user.id }}</td>
                  <td>{{ user.name }}</td>
                  <td>{{ user.email }}</td>
                  <td>
                    <span class="role-badge" [class.role-admin]="user.role === 'admin'">
                      {{ user.role }}
                    </span>
                  </td>
                  <td>{{ user.createdAt | date: 'short' }}</td>
                  <td>
                    @if (user.id === authService.currentUser()?.id) {
                      <span class="muted">Current User</span>
                    } @else {
                      <button
                        type="button"
                        class="btn btn-sm btn-outline"
                        (click)="toggleRole(user)"
                      >
                        {{ user.role === 'admin' ? 'Demote to User' : 'Promote to Admin' }}
                      </button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>
  `,
})
export class AdminComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  readonly authService = inject(AuthService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  readonly users = signal<User[]>([]);
  readonly stats = signal<AdminStats | null>(null);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.apiService
      .getAdminUsers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.users.set(res.users);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.errorMessage.set(extractApiErrorMessage(err, 'Failed to load users'));
        },
      });

    this.apiService
      .getAdminStats()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.stats.set(res.stats),
      });
  }

  toggleRole(user: User): void {
    const nextRole: UserRole = user.role === 'admin' ? 'user' : 'admin';
    this.apiService
      .updateUserRole(user.id, nextRole)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
      next: (res) => {
        this.notifications.success(`Updated ${res.user.name}'s role to ${res.user.role}.`);
        this.loadAll();
      },
      error: (err) => {
        this.notifications.error(extractApiErrorMessage(err, 'Failed to update user role'));
      },
    });
  }
}
