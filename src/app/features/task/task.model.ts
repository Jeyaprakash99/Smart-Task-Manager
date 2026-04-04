export type Priority = 'low' | 'medium' | 'high';
export type TaskStatus = 'todo' | 'in-progress' | 'done';
export type Category = 'work' | 'personal' | 'finance' | 'health' | 'other';

export interface Task {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  priority: Priority;
  status: TaskStatus;
  category: Category;
  dueDate: Date;
  createdAt: Date;
  tags: string[];
  subtasks: Subtask[];
  notes: string;
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}