import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AdminStats,
  CreateTaskRequest,
  Task,
  TaskStatus,
  UpdateTaskRequest,
} from '../../shared/models/task.model';
import { User, UserRole } from '../../shared/models/user.model';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  // Task Endpoints
  getTasks(status?: TaskStatus | ''): Observable<{ tasks: Task[] }> {
    let params = new HttpParams();
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<{ tasks: Task[] }>(`${this.baseUrl}/tasks`, { params });
  }

  getTaskById(id: number): Observable<{ task: Task }> {
    return this.http.get<{ task: Task }>(`${this.baseUrl}/tasks/${id}`);
  }

  createTask(payload: CreateTaskRequest): Observable<{ message: string; task: Task }> {
    return this.http.post<{ message: string; task: Task }>(`${this.baseUrl}/tasks`, payload);
  }

  updateTask(id: number, payload: UpdateTaskRequest): Observable<{ message: string; task: Task }> {
    return this.http.put<{ message: string; task: Task }>(`${this.baseUrl}/tasks/${id}`, payload);
  }

  deleteTask(id: number): Observable<{ message: string; taskId: number }> {
    return this.http.delete<{ message: string; taskId: number }>(`${this.baseUrl}/tasks/${id}`);
  }

  // Admin Endpoints
  getAdminUsers(): Observable<{ users: User[] }> {
    return this.http.get<{ users: User[] }>(`${this.baseUrl}/admin/users`);
  }

  updateUserRole(userId: number, role: UserRole): Observable<{ message: string; user: User }> {
    return this.http.patch<{ message: string; user: User }>(
      `${this.baseUrl}/admin/users/${userId}/role`,
      { role }
    );
  }

  getAdminStats(): Observable<{ stats: AdminStats }> {
    return this.http.get<{ stats: AdminStats }>(`${this.baseUrl}/admin/stats`);
  }
}
