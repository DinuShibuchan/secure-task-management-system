export type TaskStatus = 'Pending' | 'In Progress' | 'Completed';

export interface Task {
  id: number;
  title: string;
  description: string;
  status: TaskStatus;
  createdBy: number;
  creatorName: string;
  creatorEmail: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskRequest {
  title: string;
  description?: string;
  status?: TaskStatus;
}

export interface UpdateTaskRequest {
  title?: string;
  description?: string;
  status?: TaskStatus;
}

export interface AdminStats {
  totalUsers: number;
  totalTasks: number;
  tasksByStatus: {
    Pending: number;
    'In Progress': number;
    Completed: number;
  };
}
