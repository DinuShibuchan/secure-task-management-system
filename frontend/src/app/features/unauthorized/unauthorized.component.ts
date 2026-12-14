import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-unauthorized',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="unauthorized-page">
      <div class="card unauthorized-card">
        <div class="error-code">403</div>
        <h1>Access Denied</h1>
        <p>
          You are authenticated, but your current role does not have permission to access this
          resource.
        </p>
        <div class="unauthorized-actions">
          <a routerLink="/dashboard" class="btn btn-primary">Return to Dashboard</a>
          <a routerLink="/tasks" class="btn btn-outline">Go to My Tasks</a>
        </div>
      </div>
    </div>
  `,
})
export class UnauthorizedComponent {}
