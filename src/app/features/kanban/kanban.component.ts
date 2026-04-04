import { Component, inject, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TaskService } from '../task/task.service';
import { Task, TaskStatus } from '../task/task.model';

@Component({
  selector: 'app-kanban',
  standalone: true,
  imports: [CommonModule],
  styles: [`
    .kanban-board { display:grid; grid-template-columns:repeat(3,1fr); gap:1rem; }
    .kanban-col {
      background:var(--surface); border:1px solid var(--border);
      border-radius:16px; padding:1rem; min-height:400px;
    }
    .kanban-col.drag-target { border:2px dashed var(--accent); background:rgba(59,130,246,0.05); }
    .col-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:0.85rem; }
    .col-title  { font-size:0.78rem; font-weight:700; text-transform:uppercase; letter-spacing:0.09em; font-family:var(--mono); }
    .col-count  { font-size:0.7rem; font-family:var(--mono); background:var(--surface2); border-radius:99px; padding:0.1rem 0.5rem; color:var(--text2); }
    .col-accent { height:3px; border-radius:99px; margin-bottom:1rem; }

    .kanban-card {
      background:var(--surface2); border:1px solid var(--border);
      border-radius:10px; padding:0.8rem; margin-bottom:0.5rem;
      cursor:grab; transition:all 0.18s; user-select:none;
      animation:fadeUp 0.2s ease;
    }
    .kanban-card:hover { border-color:rgba(59,130,246,0.3); transform:translateY(-1px); box-shadow:0 4px 16px rgba(0,0,0,0.3); }
    .kanban-card.dragging   { opacity:0.2; }
    .kanban-card.drag-over  { border:2px dashed var(--accent) !important; }

    .card-title { font-size:0.85rem; font-weight:600; margin-bottom:0.4rem; }
    .card-meta  { display:flex; align-items:center; gap:0.35rem; flex-wrap:wrap; }
    .card-due   { font-size:0.68rem; color:var(--text3); font-family:var(--mono); }
    .card-due.overdue { color:var(--danger); }
    .card-subtasks { font-size:0.68rem; color:var(--text3); font-family:var(--mono); margin-top:0.4rem; }
    .subtask-mini-bar { height:3px; background:var(--surface3); border-radius:99px; margin-top:0.3rem; overflow:hidden; }
    .subtask-mini-fill{ height:100%; background:var(--success); border-radius:99px; }

    .kanban-empty { text-align:center; padding:2rem 0.5rem; color:var(--text3); font-size:0.8rem; }

    @media(max-width:768px){ .kanban-board{grid-template-columns:1fr;} }
  `],
  template: `
    <div class="kanban-board">
      @for (col of columns; track col.status) {
        <div class="kanban-col"
          [class.drag-target]="colDragOver === col.status"
          (dragover)="onColDragOver($event, col.status)"
          (dragleave)="colDragOver = null"
          (drop)="onColDrop($event, col.status)"
        >
          <div class="col-accent" [style.background]="col.color"></div>
          <div class="col-header">
            <span class="col-title" [style.color]="col.color">{{ col.label }}</span>
            <span class="col-count">{{ getColTasks(col.status).length }}</span>
          </div>

          @if (getColTasks(col.status).length === 0) {
            <div class="kanban-empty">Drop tasks here</div>
          }

          @for (task of getColTasks(col.status); track task.id) {
            <div class="kanban-card"
              draggable="true"
              [class.dragging]="draggedId === task.id"
              [class.drag-over]="cardDragOver === task.id"
              (dragstart)="onDragStart($event, task.id)"
              (dragover)="onCardDragOver($event, task.id)"
              (dragleave)="cardDragOver = null"
              (drop)="onCardDrop($event, task.id)"
              (dragend)="draggedId=null; cardDragOver=null; colDragOver=null"
            >
              <div class="card-title">{{ task.title }}</div>
              <div class="card-meta">
                <span class="badge badge-{{task.priority}}">{{ task.priority }}</span>
                <span class="badge badge-{{task.category}}">{{ task.category }}</span>
                @if (task.dueDate) {
                  <span class="card-due" [class.overdue]="isOverdue(task)">📅 {{ fmt(task.dueDate) }}</span>
                }
              </div>
              @if ((task.subtasks?.length ?? 0) > 0) {
                <div class="card-subtasks">
                  {{ doneSubs(task) }}/{{ task.subtasks.length }} subtasks
                  <div class="subtask-mini-bar">
                    <div class="subtask-mini-fill" [style.width.%]="subPct(task)"></div>
                  </div>
                </div>
              }
            </div>
          }
        </div>
      }
    </div>
  `
})
export class KanbanComponent {
  svc = inject(TaskService);

  columns = [
    { status: 'todo'        as TaskStatus, label: 'To Do',       color: '#94a3b8' },
    { status: 'in-progress' as TaskStatus, label: 'In Progress', color: '#3b82f6' },
    { status: 'done'        as TaskStatus, label: 'Done',        color: '#10b981' },
  ];

  draggedId:    string|null = null;
  cardDragOver: string|null = null;
  colDragOver:  TaskStatus|null = null;

  getColTasks(status: TaskStatus): Task[] {
    return this.svc.getTasks().filter(t => t.status === status);
  }

  onDragStart(e: DragEvent, id: string) { this.draggedId=id; e.dataTransfer?.setData('text/plain',id); }

  onCardDragOver(e: DragEvent, id: string) { e.preventDefault(); e.stopPropagation(); this.cardDragOver=id; this.colDragOver=null; }
  onColDragOver(e: DragEvent, status: TaskStatus) { e.preventDefault(); this.colDragOver=status; }

  onCardDrop(e: DragEvent, targetId: string) {
    e.preventDefault(); e.stopPropagation();
    const src = e.dataTransfer?.getData('text/plain');
    if (src && src !== targetId) {
      const target = this.svc.getTasks().find(t=>t.id===targetId);
      if (target) {
        const srcTask = this.svc.getTasks().find(t=>t.id===src);
        if (srcTask) this.svc.updateTask({...srcTask, status: target.status, completed: target.status==='done'});
      }
      this.svc.reorderTasks(src, targetId);
    }
    this.draggedId=null; this.cardDragOver=null; this.colDragOver=null;
  }

  onColDrop(e: DragEvent, status: TaskStatus) {
    e.preventDefault();
    const src = e.dataTransfer?.getData('text/plain');
    if (src) {
      const task = this.svc.getTasks().find(t=>t.id===src);
      if (task) this.svc.updateTask({...task, status, completed: status==='done'});
    }
    this.draggedId=null; this.colDragOver=null;
  }

  isOverdue(t: Task) { const d=new Date();d.setHours(0,0,0,0); return !t.completed && new Date(t.dueDate)<d; }
  fmt(d: Date|string) { return new Date(d).toLocaleDateString('en-GB',{day:'2-digit',month:'short'}); }
  doneSubs(t: Task) { return (t.subtasks||[]).filter(s=>s.completed).length; }
  subPct(t: Task) { return t.subtasks?.length ? Math.round((this.doneSubs(t)/t.subtasks.length)*100) : 0; }
}