import type { TaskCategoryId } from './categories';

export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'todo' | 'in_progress' | 'done';

export interface Task {
  id: string;
  title: string;
  description: string;
  deadlineAt: Date;
  priority: TaskPriority;
  status: TaskStatus;
  category: TaskCategoryId;
  userId: string;
  createdAt: Date;
  updatedAt: Date | null;
  completedAt: Date | null;
  completionNote: string;
}

export interface TaskInput {
  title: string;
  description: string;
  deadlineAt: Date;
  priority: TaskPriority;
  status: TaskStatus;
  category: TaskCategoryId;
}

/** Firestore-compatible patch (includes closure note). */
export type TaskPatch = Partial<TaskInput> & {
  completionNote?: string;
};
