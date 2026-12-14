import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { extractApiErrorMessage } from '../../shared/models/api-error.model';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const notifications = inject(NotificationService);

  const isApiRequest = req.url.startsWith(environment.apiUrl);
  const isAuthEndpoint =
    req.url.endsWith('/auth/login') || req.url.endsWith('/auth/register');

  let outgoingReq = req;
  if (isApiRequest && !isAuthEndpoint) {
    const token = authService.getToken();
    if (token) {
      outgoingReq = req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
        },
      });
    }
  }

  return next(outgoingReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (isApiRequest && !isAuthEndpoint) {
        if (error.status === 401) {
          const hadSession = Boolean(authService.getToken());
          authService.clearSession();
          if (hadSession && !router.url.startsWith('/login')) {
            notifications.error(
              extractApiErrorMessage(error, 'Session expired or invalid. Please log in again.')
            );
            void router.navigate(['/login']);
          }
        } else if (error.status === 403) {
          notifications.error(
            extractApiErrorMessage(error, 'Access denied: insufficient permissions.')
          );
        }
      }
      return throwError(() => error);
    })
  );
};
