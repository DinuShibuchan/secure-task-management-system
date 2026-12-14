import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../core/services/auth.service';
import { extractApiErrorMessage } from '../../shared/models/api-error.model';
import { User } from '../../shared/models/user.model';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [DatePipe],
  template: `
    <div class="page-header">
      <div>
        <h1>User Profile</h1>
        <p class="page-subtitle">Fetched live from <code>GET /api/auth/me</code></p>
      </div>
      <button type="button" class="btn btn-outline" (click)="loadProfile()" [disabled]="loading()">
        {{ loading() ? 'Refreshing...' : 'Refresh Profile' }}
      </button>
    </div>

    @if (errorMessage()) {
      <div class="alert alert-error" role="alert">{{ errorMessage() }}</div>
    }

    @if (loading() && !profile()) {
      <div class="card"><p class="muted">Loading profile...</p></div>
    } @else if (profile(); as user) {
      <div class="card profile-card">
        <div class="profile-grid">
          <div class="profile-field">
            <span class="field-label">User ID</span>
            <span class="field-value">#{{ user.id }}</span>
          </div>
          <div class="profile-field">
            <span class="field-label">Full Name</span>
            <span class="field-value">{{ user.name }}</span>
          </div>
          <div class="profile-field">
            <span class="field-label">Email Address</span>
            <span class="field-value">{{ user.email }}</span>
          </div>
          <div class="profile-field">
            <span class="field-label">Role</span>
            <span class="field-value">
              <span class="role-badge" [class.role-admin]="user.role === 'admin'">
                {{ user.role }}
              </span>
            </span>
          </div>
          <div class="profile-field">
            <span class="field-label">Account Created</span>
            <span class="field-value">{{ user.createdAt | date: 'medium' }}</span>
          </div>
          <div class="profile-field">
            <span class="field-label">Token Expiration</span>
            <span class="field-value">
              @if (tokenExpiresAt(); as exp) {
                {{ exp | date: 'medium' }}
              } @else {
                Active JWT
              }
            </span>
          </div>
        </div>
      </div>
    }
  `,
})
export class ProfileComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly profile = signal<User | null>(this.authService.currentUser());
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly tokenExpiresAt = signal<Date | null>(this.authService.getTokenExpiration());

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.authService
      .fetchProfile()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
      next: (res) => {
        this.profile.set(res.user);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(extractApiErrorMessage(err, 'Failed to load profile'));
      },
    });
  }
}
