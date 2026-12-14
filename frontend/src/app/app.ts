import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/services/auth.service';
import { NotificationsComponent } from './shared/components/notifications/notifications.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NotificationsComponent],
  template: `
    <app-notifications />
    <router-outlet />
  `,
})
export class App implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    // Re-validate stored JWT against backend on browser refresh
    if (this.authService.isAuthenticated()) {
      this.authService
        .fetchProfile()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          error: () => {
            // 401 handled by authInterceptor
          },
        });
    }
  }
}
