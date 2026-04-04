import { Component, inject, Output, EventEmitter } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { TaskService } from '../task.service';
import { v4 as uuidv4 } from 'uuid';
import { Category, Priority, TaskStatus } from '../task.model';

@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [FormsModule, CommonModule],
  styles: [`
    .form-grid { display:grid; grid-template-columns:1fr 1fr; gap:0.75rem; }
    .full { grid-column:1/-1; }
    label { font-size:0.77rem; color:var(--text2); font-weight:600; display:block; margin-bottom:0.28rem; }
    .error { font-size:0.73rem; color:var(--danger); margin-top:0.2rem; }
    .char  { font-size:0.7rem; color:var(--text3); font-family:var(--mono); float:right; }

    .tag-wrap {
      display:flex; flex-wrap:wrap; gap:0.35rem; align-items:center;
      padding:0.4rem 0.75rem; background:var(--surface2);
      border:1px solid var(--border); border-radius:var(--radius);
    }
    .tag { display:inline-flex; align-items:center; gap:0.25rem; padding:0.15rem 0.5rem; background:rgba(59,130,246,0.15); color:var(--accent); border-radius:99px; font-size:0.7rem; font-weight:600; }
    .tag-x { cursor:pointer; opacity:0.6; } .tag-x:hover{opacity:1;}
    .tag-input { background:none; border:none; color:var(--text1); font-family:var(--font); font-size:0.82rem; outline:none; min-width:80px; flex:1; }

    .subtask-row { display:flex; align-items:center; gap:0.5rem; padding:0.35rem 0; border-bottom:1px solid var(--border); }
    .subtask-row:last-child { border:none; }
    .subtask-title { font-size:0.82rem; flex:1; }

    .form-actions { display:flex; align-items:center; gap:0.75rem; margin-top:1rem; }
    .success-flash { font-size:0.8rem; color:var(--success); animation:fadeUp 0.3s ease; }

    .tabs { display:flex; gap:0.25rem; background:var(--surface2); border-radius:8px; padding:3px; margin-bottom:1rem; }
    .tab  { flex:1; padding:0.35rem; border:none; border-radius:6px; font-size:0.78rem; font-weight:600; cursor:pointer; background:transparent; color:var(--text3); transition:all 0.15s; font-family:var(--font); }
    .tab.active { background:var(--surface3); color:var(--text1); }
  `],
  template: `
    <div class="tabs">
      <button class="tab" [class.active]="activeTab===0" (click)="activeTab=0">Basic</button>
      <button class="tab" [class.active]="activeTab===1" (click)="activeTab=1">Details</button>
      <button class="tab" [class.active]="activeTab===2" (click)="activeTab=2">Subtasks</button>
    </div>

    <!-- Tab 0: Basic -->
    @if (activeTab === 0) {
      <div class="form-grid">
        <div class="full">
          <label>Title *</label>
          <input class="form-control" [(ngModel)]="title" (ngModelChange)="touched=true"
            placeholder="What needs to be done?" maxlength="100"/>
          @if (touched && !title.trim()) { <div class="error">Title is required.</div> }
        </div>

        <div class="full">
          <label>
            Description
            <span class="char">{{ description.length }}/300</span>
          </label>
          <textarea class="form-control" [(ngModel)]="description"
            placeholder="Add context or details…" maxlength="300"></textarea>
        </div>

        <div>
          <label>Priority</label>
          <select class="form-control" [(ngModel)]="priority">
            <option value="low">🟢 Low</option>
            <option value="medium">🟡 Medium</option>
            <option value="high">🔴 High</option>
          </select>
        </div>

        <div>
          <label>Status</label>
          <select class="form-control" [(ngModel)]="status">
            <option value="todo">📌 To Do</option>
            <option value="in-progress">⚡ In Progress</option>
            <option value="done">✅ Done</option>
          </select>
        </div>
      </div>
    }

    <!-- Tab 1: Details -->
    @if (activeTab === 1) {
      <div class="form-grid">
        <div>
          <label>Category</label>
          <select class="form-control" [(ngModel)]="category">
            <option value="work">💼 Work</option>
            <option value="personal">👤 Personal</option>
            <option value="finance">💰 Finance</option>
            <option value="health">🏃 Health</option>
            <option value="other">📦 Other</option>
          </select>
        </div>

        <div>
          <label>Due Date</label>
          <input type="date" class="form-control" [(ngModel)]="dueDate"/>
        </div>

        <div class="full">
          <label>Tags (press Enter to add)</label>
          <div class="tag-wrap">
            @for (tag of tags; track tag) {
              <span class="tag">
                {{ tag }}
                <span class="tag-x" (click)="removeTag(tag)">✕</span>
              </span>
            }
            <input class="tag-input" [(ngModel)]="tagInput"
              placeholder="Add tag…"
              (keydown.enter)="addTag()"
              (keydown.backspace)="onTagBackspace()"/>
          </div>
        </div>

        <div class="full">
          <label>Notes</label>
          <textarea class="form-control" [(ngModel)]="notes"
            placeholder="Additional notes, links, references…" style="min-height:90px"></textarea>
        </div>
      </div>
    }

    <!-- Tab 2: Subtasks -->
    @if (activeTab === 2) {
      <div style="margin-bottom:0.75rem">
        <div style="display:flex;gap:0.5rem">
          <input class="form-control" [(ngModel)]="subtaskInput"
            placeholder="Add a subtask…" (keydown.enter)="addSubtask()"/>
          <button class="btn btn-secondary btn-sm" (click)="addSubtask()">Add</button>
        </div>
      </div>

      @if (subtasks.length === 0) {
        <div style="color:var(--text3);font-size:0.82rem;text-align:center;padding:1rem 0">
          No subtasks yet. Break your task into smaller steps.
        </div>
      }

      @for (s of subtasks; track s.id) {
        <div class="subtask-row">
          <div class="task-check" [class.done]="s.completed" (click)="s.completed=!s.completed"
            style="width:18px;height:18px;border-radius:5px;border:2px solid var(--border2);background:transparent;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            @if (s.completed) { <span style="color:#fff;font-size:0.6rem;font-weight:700">✓</span> }
          </div>
          <span class="subtask-title" [style.text-decoration]="s.completed ? 'line-through' : 'none'"
            [style.color]="s.completed ? 'var(--text3)' : 'var(--text1)'">{{ s.title }}</span>
          <button class="btn btn-danger btn-xs" (click)="removeSubtask(s.id)">✕</button>
        </div>
      }
    }

    <div class="form-actions">
      <button class="btn btn-primary" (click)="save()">Save Task</button>
      <button class="btn btn-ghost btn-sm" (click)="reset()">Clear</button>
      @if (justSaved) {
        <span class="success-flash">✓ Saved!</span>
      }
    </div>
  `
})
export class TaskFormComponent {
  private svc = inject(TaskService);
  @Output() taskSaved = new EventEmitter<void>();

  activeTab = 0;
  touched   = false;
  justSaved = false;

  title       = '';
  description = '';
  priority: Priority    = 'medium';
  status: TaskStatus    = 'todo';
  category: Category    = 'work';
  dueDate     = '';
  notes       = '';
  tags:      string[]   = [];
  tagInput   = '';
  subtasks: { id:string; title:string; completed:boolean }[] = [];
  subtaskInput = '';

  addTag() {
    const t = this.tagInput.trim().toLowerCase();
    if (t && !this.tags.includes(t)) this.tags.push(t);
    this.tagInput = '';
  }
  removeTag(tag: string) { this.tags = this.tags.filter(t => t !== tag); }
  onTagBackspace() { if (!this.tagInput && this.tags.length) this.tags.pop(); }

  addSubtask() {
    const t = this.subtaskInput.trim();
    if (!t) return;
    this.subtasks.push({ id: uuidv4(), title: t, completed: false });
    this.subtaskInput = '';
  }
  removeSubtask(id: string) { this.subtasks = this.subtasks.filter(s => s.id !== id); }

  save() {
    this.touched = true;
    if (!this.title.trim()) return;

    this.svc.addTask({
      id:          uuidv4(),
      title:       this.title.trim(),
      description: this.description.trim(),
      priority:    this.priority,
      status:      this.status,
      category:    this.category,
      dueDate:     this.dueDate ? new Date(this.dueDate) : new Date(),
      createdAt:   new Date(),
      completed:   this.status === 'done',
      tags:        [...this.tags],
      subtasks:    [...this.subtasks],
      notes:       this.notes.trim(),
    });

    this.justSaved = true;
    setTimeout(() => this.justSaved = false, 2000);
    this.reset();
    this.taskSaved.emit();
  }

  reset() {
    this.title = ''; this.description = ''; this.priority = 'medium';
    this.status = 'todo'; this.category = 'work'; this.dueDate = '';
    this.notes = ''; this.tags = []; this.tagInput = '';
    this.subtasks = []; this.subtaskInput = ''; this.touched = false; this.activeTab = 0;
  }
}