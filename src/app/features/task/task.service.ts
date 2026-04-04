import { Injectable, signal, computed } from '@angular/core';
import { Task } from './task.model';

@Injectable({ providedIn: 'root' })
export class TaskService {
  private _tasks = signal<Task[]>(this.load());

  // Public computed slices
  allTasks    = computed(() => this._tasks());
  totalCount  = computed(() => this._tasks().length);
  doneCount   = computed(() => this._tasks().filter(t => t.completed).length);
  highCount   = computed(() => this._tasks().filter(t => t.priority === 'high' && !t.completed).length);
  overdueCount = computed(() => {
    const today = new Date(); today.setHours(0,0,0,0);
    return this._tasks().filter(t => !t.completed && new Date(t.dueDate) < today).length;
  });

  getTasks(): Task[] { return this._tasks(); }

  addTask(task: Task): void {
    this._tasks.update(tasks => [task, ...tasks]);
    this.save();
  }

  updateTask(updated: Task): void {
    this._tasks.update(tasks => tasks.map(t => t.id === updated.id ? updated : t));
    this.save();
  }

  deleteTask(id: string): void {
    this._tasks.update(tasks => tasks.filter(t => t.id !== id));
    this.save();
  }

  toggleComplete(id: string): void {
    this._tasks.update(tasks =>
      tasks.map(t => t.id === id
        ? { ...t, completed: !t.completed, status: !t.completed ? 'done' : 'todo' }
        : t)
    );
    this.save();
  }

  reorderTasks(sourceId: string, targetId: string | null): void {
    this._tasks.update(tasks => {
      const list = [...tasks];
      const from = list.findIndex(t => t.id === sourceId);
      const to   = targetId ? list.findIndex(t => t.id === targetId) : 0;
      if (from === -1) return list;
      const [item] = list.splice(from, 1);
      list.splice(to < 0 ? 0 : to, 0, item);
      return list;
    });
    this.save();
  }

  clearCompleted(): void {
    this._tasks.update(tasks => tasks.filter(t => !t.completed));
    this.save();
  }

  private load(): Task[] {
    try {
      const raw = localStorage.getItem('taskflow_tasks');
      if (!raw) return [];
      return (JSON.parse(raw) as Task[]).map(t => ({
        ...t,
        dueDate:   new Date(t.dueDate),
        createdAt: new Date(t.createdAt),
        subtasks:  t.subtasks || [],
        tags:      t.tags || [],
        notes:     t.notes || '',
        status:    t.status || (t.completed ? 'done' : 'todo'),
        category:  t.category || 'other',
      }));
    } catch { return []; }
  }

  private save(): void {
    localStorage.setItem('taskflow_tasks', JSON.stringify(this._tasks()));
  }
}