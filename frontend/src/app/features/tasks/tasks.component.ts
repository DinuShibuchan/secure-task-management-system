import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { extractApiErrorMessage } from '../../shared/models/api-error.model';
import { Task, TaskStatus } from '../../shared/models/task.model';

@Component({
  selector: 'app-tasks',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, DatePipe],
  template: `
    <div class="page-header">
      <div>
        <h1>Task Management</h1>
        <p class="page-subtitle">
          {{
            authService.isAdmin()
              ? 'Admin view: managing all tasks across all users'
              : 'User view: managing your own tasks'
          }}
        </p>
      </div>
      <div class="header-actions">
        <select
          class="filter-select"
          [ngModel]="statusFilter()"
          (ngModelChange)="onFilterChange($event)"
          aria-label="Filter tasks by status"
        >
          <option value="">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
        </select>
        <button type="button" class="btn btn-outline" (click)="loadTasks()">Refresh</button>
      </div>
    </div>

    <div class="tasks-layout">
      <section class="card create-task-card">
        <h2>{{ editingTask() ? 'Edit Task #' + editingTask()!.id : 'Create New Task' }}</h2>

        @if (formError()) {
          <div class="alert alert-error" role="alert">{{ formError() }}</div>
        }

        <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate>
          <div class="form-group">
            <label for="taskTitle">Title</label>
            <input
              id="taskTitle"
              type="text"
              formControlName="title"
              placeholder="e.g. Review security audit"
            />
            @if (form.controls.title.touched && form.controls.title.invalid) {
              <div class="field-error">Title is required.</div>
            }
          </div>

          <div class="form-group">
            <label for="taskDescription">Description</label>
            <textarea
              id="taskDescription"
              rows="3"
              formControlName="description"
              placeholder="Optional details about this task"
            ></textarea>
          </div>

          <div class="form-group">
            <label for="taskStatus">Status</label>
            <select id="taskStatus" formControlName="status">
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          <div class="form-actions">
            <button type="submit" class="btn btn-primary" [disabled]="submitting()">
              @if (submitting()) {
                Saving...
              } @else if (editingTask()) {
                Update Task
              } @else {
                Create Task
              }
            </button>
            @if (editingTask()) {
              <button type="button" class="btn btn-outline" (click)="cancelEdit()">
                Cancel
              </button>
            }
          </div>
        </form>
      </section>

      <section class="card tasks-list-card">
        <h2>Tasks ({{ tasks().length }})</h2>

        @if (loading()) {
          <p class="muted">Loading tasks...</p>
        } @else if (tasks().length === 0) {
          <p class="muted">No tasks found for the selected filter.</p>
        } @else {
          <div class="task-list">
            @for (task of tasks(); track task.id) {
              <article class="task-item">
                <div class="task-item-header">
                  <div>
                    <h3>{{ task.title }}</h3>
                    <div class="task-meta">
                      <span>ID #{{ task.id }}</span>
                      <span>&bull;</span>
                      <span>By {{ task.creatorName }} ({{ task.creatorEmail }})</span>
                      <span>&bull;</span>
                      <span>{{ task.createdAt | date: 'short' }}</span>
                    </div>
                  </div>
                  <span class="status-pill" [attr.data-status]="task.status">
                    {{ task.status }}
                  </span>
                </div>

                @if (task.description) {
                  <p class="task-desc">{{ task.description }}</p>
                }

                <div class="task-actions">
                  <button
                    type="button"
                    class="btn btn-sm btn-outline"
                    (click)="startEdit(task)"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    class="btn btn-sm btn-danger"
                    [disabled]="deletingTaskId() === task.id"
                    (click)="deleteTask(task)"
                  >
                    {{ deletingTaskId() === task.id ? 'Deleting...' : 'Delete' }}
                  </button>
                </div>
              </article>
            }
          </div>
        }
      </section>
    </div>
  `,
})
export class TasksComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly apiService = inject(ApiService);
  readonly authService = inject(AuthService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  readonly tasks = signal<Task[]>([]);
  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly deletingTaskId = signal<number | null>(null);
  readonly formError = signal<string | null>(null);
  readonly statusFilter = signal<TaskStatus | ''>('');
  readonly editingTask = signal<Task | null>(null);

  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required]],
    description: [''],
    status: ['Pending' as TaskStatus, [Validators.required]],
  });

  ngOnInit(): void {
    this.loadTasks();
  }

  loadTasks(): void {
    this.loading.set(true);
    this.apiService
      .getTasks(this.statusFilter())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
      next: (res) => {
        this.tasks.set(res.tasks);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.notifications.error(extractApiErrorMessage(err, 'Failed to load tasks'));
      },
    });
  }

  onFilterChange(status: TaskStatus | ''): void {
    this.statusFilter.set(status);
    this.loadTasks();
  }

  startEdit(task: Task): void {
    this.editingTask.set(task);
    this.formError.set(null);
    this.form.patchValue({
      title: task.title,
      description: task.description,
      status: task.status,
    });
  }

  cancelEdit(): void {
    this.editingTask.set(null);
    this.formError.set(null);
    this.form.reset({ title: '', description: '', status: 'Pending' });
  }

  onSubmit(): void {
    this.formError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    const { title, description, status } = this.form.getRawValue();
    const editing = this.editingTask();

    if (editing) {
      this.apiService
        .updateTask(editing.id, {
          title: title.trim(),
          description: description.trim(),
          status,
        })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.submitting.set(false);
            this.notifications.success(`Task #${editing.id} updated.`);
            this.cancelEdit();
            this.loadTasks();
          },
          error: (err) => {
            this.submitting.set(false);
            this.formError.set(extractApiErrorMessage(err, 'Failed to update task'));
          },
        });
    } else {
      this.apiService
        .createTask({
          title: title.trim(),
          description: description.trim(),
          status,
        })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.submitting.set(false);
            this.notifications.success('Task created successfully.');
            this.form.reset({ title: '', description: '', status: 'Pending' });
            this.loadTasks();
          },
          error: (err) => {
            this.submitting.set(false);
            this.formError.set(extractApiErrorMessage(err, 'Failed to create task'));
          },
        });
    }
  }

  deleteTask(task: Task): void {
    if (this.deletingTaskId() !== null) {
      return;
    }
    this.deletingTaskId.set(task.id);
    this.apiService
      .deleteTask(task.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.deletingTaskId.set(null);
          this.notifications.success(`Task #${task.id} deleted.`);
          if (this.editingTask()?.id === task.id) {
            this.cancelEdit();
          }
          this.loadTasks();
        },
        error: (err) => {
          this.deletingTaskId.set(null);
          this.notifications.error(extractApiErrorMessage(err, 'Failed to delete task'));
        },
      });
  }
}
