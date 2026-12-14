import { Component, inject } from '@angular/core';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-notifications',
  standalone: true,
  template: `
    <div class="toast-stack" aria-live="polite">
      @for (item of notifications.notifications(); track item.id) {
        <div class="toast" [class]="'toast toast-' + item.type">
          <span class="toast-message">{{ item.message }}</span>
          <button
            type="button"
            class="toast-close"
            aria-label="Dismiss notification"
            (click)="notifications.dismiss(item.id)"
          >
            &times;
          </button>
        </div>
      }
    </div>
  `,
})
export class NotificationsComponent {
  readonly notifications = inject(NotificationService);
}
