import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { extractApiErrorMessage } from '../../../shared/models/api-error.model';

function passwordsMatchValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;
  if (!password || !confirmPassword) {
    return null;
  }
  return password === confirmPassword ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-card">
        <div class="auth-header">
          <div class="auth-badge">New Account</div>
          <h1>Create Account</h1>
          <p>Register to start managing your tasks securely</p>
        </div>

        @if (errorMessage()) {
          <div class="alert alert-error" role="alert">
            {{ errorMessage() }}
          </div>
        }

        @if (successMessage()) {
          <div class="alert alert-success" role="status">
            {{ successMessage() }}
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate>
          <div class="form-group">
            <label for="name">Full Name</label>
            <input
              id="name"
              type="text"
              formControlName="name"
              placeholder="Alice User"
              autocomplete="name"
            />
            @if (form.controls.name.touched && form.controls.name.invalid) {
              <div class="field-error">
                @if (form.controls.name.errors?.['required']) {
                  Name is required.
                } @else if (form.controls.name.errors?.['minlength']) {
                  Name must be at least 2 characters.
                }
              </div>
            }
          </div>

          <div class="form-group">
            <label for="email">Email Address</label>
            <input
              id="email"
              type="email"
              formControlName="email"
              placeholder="alice@example.com"
              autocomplete="email"
            />
            @if (form.controls.email.touched && form.controls.email.invalid) {
              <div class="field-error">
                @if (form.controls.email.errors?.['required']) {
                  Email is required.
                } @else if (form.controls.email.errors?.['email']) {
                  Enter a valid email address.
                }
              </div>
            }
          </div>

          <div class="form-group">
            <label for="password">Password</label>
            <div class="password-input-wrap">
              <input
                id="password"
                [type]="showPassword() ? 'text' : 'password'"
                formControlName="password"
                placeholder="Minimum 6 characters"
                autocomplete="new-password"
              />
              <button
                type="button"
                class="toggle-password-btn"
                (click)="togglePassword()"
                [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
              >
                {{ showPassword() ? 'Hide' : 'Show' }}
              </button>
            </div>
            @if (form.controls.password.touched && form.controls.password.invalid) {
              <div class="field-error">
                @if (form.controls.password.errors?.['required']) {
                  Password is required.
                } @else if (form.controls.password.errors?.['minlength']) {
                  Password must be at least 6 characters.
                }
              </div>
            }
          </div>

          <div class="form-group">
            <label for="confirmPassword">Confirm Password</label>
            <input
              id="confirmPassword"
              [type]="showPassword() ? 'text' : 'password'"
              formControlName="confirmPassword"
              placeholder="Re-enter your password"
              autocomplete="new-password"
            />
            @if (
              form.controls.confirmPassword.touched &&
              (form.controls.confirmPassword.invalid || form.errors?.['passwordMismatch'])
            ) {
              <div class="field-error">
                @if (form.controls.confirmPassword.errors?.['required']) {
                  Please confirm your password.
                } @else if (form.errors?.['passwordMismatch']) {
                  Passwords do not match.
                }
              </div>
            }
          </div>

          <button type="submit" class="btn btn-primary btn-full" [disabled]="loading()">
            @if (loading()) {
              Creating account...
            } @else {
              Register
            }
          </button>
        </form>

        <div class="auth-footer">
          Already have an account?
          <a routerLink="/login">Sign in</a>
        </div>
      </div>
    </div>
  `,
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private redirectTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.redirectTimer !== null) {
        clearTimeout(this.redirectTimer);
      }
    });
  }

  readonly loading = signal(false);
  readonly showPassword = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group(
    {
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: passwordsMatchValidator }
  );

  togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  onSubmit(): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    const { name, email, password } = this.form.getRawValue();

    this.authService
      .register({
        name: name.trim(),
        email: email.trim(),
        password,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.successMessage.set('Registration successful! Redirecting to sign in...');
          this.notifications.success('Account created. You can now sign in.');
          this.redirectTimer = setTimeout(() => {
            void this.router.navigate(['/login']);
          }, 900);
        },
        error: (err) => {
          this.loading.set(false);
          this.errorMessage.set(extractApiErrorMessage(err, 'Registration failed'));
        },
      });
  }
}
