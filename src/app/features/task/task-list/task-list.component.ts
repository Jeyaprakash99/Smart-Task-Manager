import { Component, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { TaskService } from '../task.service';
import { Task, Priority } from '../task.model';
import { TaskFormComponent } from '../task-form/task-form.component';

const PRIORITY_ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [FormsModule, CommonModule, TaskFormComponent],
  styles: [`
    .toolbar { display:flex; flex-wrap:wrap; gap:0.6rem; align-items:center; margin-bottom:1rem; }
    .search-wrap { position:relative; flex:1; min-width:200px; }
    .search-icon { position:absolute; left:0.75rem; top:50%; transform:translateY(-50%); color:var(--text3); pointer-events:none; }
    .search-input { padding-left:2.2rem !important; }

    .filter-tabs { display:flex; gap:0.2rem; background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:3px; }
    .filter-tab  { padding:0.3rem 0.65rem; border-radius:6px; border:none; font-size:0.78rem; font-weight:600; cursor:pointer; background:transparent; color:var(--text3); transition:all 0.15s; font-family:var(--font); }
    .filter-tab.active { background:var(--accent); color:#fff; }

    .sort-sel { padding:0.4rem 0.65rem !important; font-size:0.78rem !important; width:auto !important; }

    .priority-chips { display:flex; gap:0.35rem; flex-wrap:wrap; margin-bottom:0.75rem; }
    .p-chip { padding:0.28rem 0.7rem; border-radius:99px; border:none; font-size:0.72rem; font-weight:700; cursor:pointer; transition:all 0.15s; font-family:var(--mono); background:var(--surface2); color:var(--text3); border:1px solid var(--border); }
    .p-chip.active-high   { background:rgba(239,68,68,0.22);  color:var(--danger);  border-color:var(--danger);  }
    .p-chip.active-medium { background:rgba(245,158,11,0.22); color:var(--gold);    border-color:var(--gold);    }
    .p-chip.active-low    { background:rgba(16,185,129,0.22); color:var(--success); border-color:var(--success); }
    .p-chip.active-all    { background:var(--accent); color:#fff; border-color:var(--accent); }

    .list-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:0.6rem; }
    .list-count  { font-size:0.72rem; color:var(--text3); font-family:var(--mono); }

    .task-item {
      background:var(--surface); border:1px solid var(--border); border-radius:12px;
      padding:0.9rem 1rem; margin-bottom:0.45rem;
      display:flex; align-items:flex-start; gap:0.8rem;
      transition:all 0.2s; cursor:grab; user-select:none;
      animation:fadeUp 0.22s ease forwards;
    }
    .task-item:hover { border-color:rgba(59,130,246,0.3); background:var(--surface2); transform:translateY(-1px); box-shadow:0 4px 20px rgba(0,0,0,0.3); }
    .task-item.dragging  { opacity:0.25; transform:scale(0.97); }
    .task-item.drag-over { border:2px dashed var(--accent) !important; background:rgba(59,130,246,0.07) !important; transform:none !important; }

    .task-check {
      width:20px; height:20px; border-radius:6px; border:2px solid var(--border2);
      background:transparent; cursor:pointer; flex-shrink:0; margin-top:2px;
      display:flex; align-items:center; justify-content:center; transition:all 0.15s;
    }
    .task-check.done { background:var(--success); border-color:var(--success); }
    .task-check.done::after { content:'✓'; color:#fff; font-size:0.65rem; font-weight:700; }

    .task-body   { flex:1; min-width:0; }
    .task-title  { font-size:0.88rem; font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .task-desc   { font-size:0.77rem; color:var(--text2); margin-top:0.18rem; overflow:hidden; display:-webkit-box; -webkit-line-clamp:1; -webkit-box-orient:vertical; }
    .task-meta   { display:flex; align-items:center; gap:0.4rem; margin-top:0.45rem; flex-wrap:wrap; }
    .task-actions{ display:flex; gap:0.25rem; flex-shrink:0; opacity:0; transition:opacity 0.15s; }
    .task-item:hover .task-actions { opacity:1; }
    .drag-handle { color:var(--text3); font-size:0.85rem; cursor:grab; flex-shrink:0; }

    .subtask-progress { display:flex; align-items:center; gap:0.4rem; }
    .sp-bar { width:48px; height:4px; background:var(--surface3); border-radius:99px; overflow:hidden; }
    .sp-fill{ height:100%; background:var(--success); border-radius:99px; }
    .sp-text{ font-size:0.67rem; color:var(--text3); font-family:var(--mono); }

    .due-date { font-size:0.7rem; color:var(--text3); font-family:var(--mono); }
    .due-date.overdue { color:var(--danger); }

    .section-sep { font-size:0.67rem; font-weight:700; text-transform:uppercase; letter-spacing:0.1em; color:var(--text3); font-family:var(--mono); margin:1rem 0 0.45rem; display:flex; align-items:center; gap:0.5rem; }
    .section-sep::after { content:''; flex:1; height:1px; background:var(--border); }

    .empty-state { text-align:center; padding:3rem 1rem; color:var(--text3); }
    .empty-icon  { font-size:2.5rem; margin-bottom:0.75rem; opacity:0.25; }

    .task-completed .task-title { text-decoration:line-through; color:var(--text3); }

    .bulk-bar {
      display:flex; align-items:center; gap:0.75rem;
      padding:0.6rem 1rem; background:rgba(59,130,246,0.1);
      border:1px solid rgba(59,130,246,0.3); border-radius:10px; margin-bottom:0.75rem;
      animation:fadeUp 0.2s ease;
    }
  `],
  template: `
    <!-- Toolbar -->
    <div class="toolbar">
      <div class="search-wrap">
        <span class="search-icon">🔍</span>
        <input class="form-control search-input" [(ngModel)]="searchQuery" placeholder="Search tasks, tags…"/>
      </div>

      <div class="filter-tabs">
        @for (f of filterOpts; track f.v) {
          <button class="filter-tab" [class.active]="filterStatus()===f.v" (click)="filterStatus.set(f.v)">{{ f.l }}</button>
        }
      </div>

      <select class="form-control sort-sel" [(ngModel)]="sortKey">
        <option value="created">📅 Date Added</option>
        <option value="dueDate">⏰ Due Date</option>
        <option value="priority">🔥 Priority</option>
        <option value="title">🔤 Title A–Z</option>
        <option value="status">📌 Status</option>
      </select>
    </div>

    <!-- Priority chips -->
    <div class="priority-chips">
      @for (c of priorityChips; track c.v) {
        <button class="p-chip" [class]="'p-chip ' + (priorityFilter===c.v ? 'active-'+c.v : '')"
          (click)="togglePriority(c.v)">{{ c.l }}</button>
      }
      @for (c of categoryChips; track c.v) {
        <button class="p-chip" [class]="'p-chip ' + (catFilter===c.v ? 'active-all' : '')"
          (click)="toggleCat(c.v)">{{ c.l }}</button>
      }
    </div>

    <!-- Bulk action bar -->
    @if (selected().size > 0) {
      <div class="bulk-bar">
        <span style="font-size:0.82rem;font-weight:600">{{ selected().size }} selected</span>
        <button class="btn btn-success btn-sm" (click)="bulkComplete()">✓ Complete</button>
        <button class="btn btn-danger btn-sm" (click)="bulkDelete()">🗑 Delete</button>
        <button class="btn btn-ghost btn-sm" (click)="clearSelection()">Clear</button>
      </div>
    }

    <!-- List header -->
    <div class="list-header">
      <span class="list-count">{{ activeTasks().length }} active · {{ completedTasks().length }} done</span>
      <div style="display:flex;gap:0.4rem">
        @if (completedTasks().length > 0) {
          <button class="btn btn-ghost btn-sm" (click)="svc.clearCompleted()">Clear done</button>
        }
      </div>
    </div>

    <!-- Empty state -->
    @if (activeTasks().length === 0 && completedTasks().length === 0) {
      <div class="empty-state">
        <div class="empty-icon">📋</div>
        <div style="font-weight:700;margin-bottom:0.3rem">No tasks yet</div>
        <div style="font-size:0.82rem">Click "+ New Task" to get started</div>
      </div>
    }
    @if (activeTasks().length === 0 && searchQuery && completedTasks().length === 0) {
      <div class="empty-state">
        <div class="empty-icon">🔍</div>
        <div style="font-weight:700">No results for "{{ searchQuery }}"</div>
      </div>
    }

    <!-- Active tasks -->
    @for (task of activeTasks(); track task.id) {
      <div class="task-item"
        draggable="true"
        [class.dragging]="draggedId===task.id"
        [class.drag-over]="dragOverId===task.id"
        (dragstart)="onDragStart($event,task.id)"
        (dragover)="onDragOver($event,task.id)"
        (dragleave)="dragOverId=null"
        (drop)="onDrop($event,task.id)"
        (dragend)="draggedId=null;dragOverId=null"
      >
        <!-- Select checkbox -->
        <input type="checkbox" style="margin-top:3px;accent-color:var(--accent);cursor:pointer;flex-shrink:0"
          [checked]="selected().has(task.id)"
          (change)="toggleSelect(task.id)"/>

        <span class="drag-handle">⠿</span>

        <div class="task-check" [class.done]="task.completed" (click)="svc.toggleComplete(task.id)"></div>

        <div class="task-body">
          <div class="task-title">{{ task.title }}</div>
          @if (task.description) {
            <div class="task-desc">{{ task.description }}</div>
          }
          <div class="task-meta">
            <span class="badge badge-{{task.priority}}">{{ task.priority }}</span>
            <span class="badge badge-{{task.category}}">{{ task.category }}</span>
            <span class="badge badge-{{task.status}}">{{ task.status }}</span>
            @if (task.dueDate) {
              <span class="due-date" [class.overdue]="isOverdue(task)">
                📅 {{ formatDate(task.dueDate) }}{{ isOverdue(task) ? ' · Overdue' : '' }}
              </span>
            }
            @if ((task.subtasks?.length ?? 0) > 0) {
              <div class="subtask-progress">
                <div class="sp-bar"><div class="sp-fill" [style.width.%]="subtaskPct(task)"></div></div>
                <span class="sp-text">{{ subtaskDone(task) }}/{{ task.subtasks.length }}</span>
              </div>
            }
            @for (tag of task.tags?.slice(0,3); track tag) {
              <span style="font-size:0.65rem;background:rgba(59,130,246,0.12);color:var(--accent);border-radius:99px;padding:0.1rem 0.45rem;font-family:var(--mono)">#{{ tag }}</span>
            }
          </div>
        </div>

        <div class="task-actions">
          <button class="btn btn-secondary btn-xs" (click)="openEdit(task)" title="Edit">✏️</button>
          <button class="btn btn-danger btn-xs" (click)="svc.deleteTask(task.id)" title="Delete">✕</button>
        </div>
      </div>
    }

    <!-- Completed section -->
    @if (completedTasks().length > 0 && filterStatus() !== 'active') {
      <div class="section-sep">Completed ({{ completedTasks().length }})</div>

      @for (task of completedTasks(); track task.id) {
        <div class="task-item task-completed" style="opacity:0.5">
          <span style="width:20px;flex-shrink:0"></span>
          <span class="drag-handle" style="visibility:hidden">⠿</span>
          <div class="task-check done" (click)="svc.toggleComplete(task.id)"></div>
          <div class="task-body">
            <div class="task-title">{{ task.title }}</div>
            <div class="task-meta">
              <span class="badge badge-{{task.priority}}">{{ task.priority }}</span>
              <span class="badge badge-{{task.category}}">{{ task.category }}</span>
            </div>
          </div>
          <div class="task-actions">
            <button class="btn btn-danger btn-xs" (click)="svc.deleteTask(task.id)">✕</button>
          </div>
        </div>
      }
    }

    <!-- Edit modal -->
    @if (editTask()) {
      <div class="modal-overlay" (click)="closeIfBackdrop($event)">
        <div class="modal">
          <div class="modal-header">
            <span class="modal-title">Edit Task</span>
            <button class="btn btn-ghost btn-sm btn-icon" (click)="editTask.set(null)">✕</button>
          </div>
          <div class="form-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:0.75rem">
            <div style="grid-column:1/-1">
              <label>Title</label>
              <input class="form-control" [(ngModel)]="editTitle"/>
            </div>
            <div style="grid-column:1/-1">
              <label>Description</label>
              <textarea class="form-control" [(ngModel)]="editDesc"></textarea>
            </div>
            <div>
              <label>Priority</label>
              <select class="form-control" [(ngModel)]="editPriority">
                <option value="low">🟢 Low</option>
                <option value="medium">🟡 Medium</option>
                <option value="high">🔴 High</option>
              </select>
            </div>
            <div>
              <label>Status</label>
              <select class="form-control" [(ngModel)]="editStatus">
                <option value="todo">📌 To Do</option>
                <option value="in-progress">⚡ In Progress</option>
                <option value="done">✅ Done</option>
              </select>
            </div>
            <div>
              <label>Category</label>
              <select class="form-control" [(ngModel)]="editCategory">
                <option value="work">💼 Work</option>
                <option value="personal">👤 Personal</option>
                <option value="finance">💰 Finance</option>
                <option value="health">🏃 Health</option>
                <option value="other">📦 Other</option>
              </select>
            </div>
            <div>
              <label>Due Date</label>
              <input type="date" class="form-control" [(ngModel)]="editDueDate"/>
            </div>
            <div style="grid-column:1/-1">
              <label>Notes</label>
              <textarea class="form-control" [(ngModel)]="editNotes" style="min-height:70px"></textarea>
            </div>
          </div>
          <div style="display:flex;gap:0.5rem;margin-top:1rem">
            <button class="btn btn-primary" (click)="saveEdit()">Save Changes</button>
            <button class="btn btn-ghost btn-sm" (click)="editTask.set(null)">Cancel</button>
          </div>
        </div>
      </div>
    }
  `
})
export class TaskListComponent {
  svc = inject(TaskService);

  searchQuery  = '';
  sortKey      = 'created';
  filterStatus = signal<'all'|'active'|'completed'>('all');
  priorityFilter = 'all';
  catFilter      = 'all';
  draggedId: string|null = null;
  dragOverId: string|null = null;
  selected = signal<Set<string>>(new Set());

  // Edit modal state
  editTask     = signal<Task|null>(null);
  editTitle    = ''; editDesc = ''; editPriority = '';
  editStatus   = ''; editCategory = ''; editDueDate = ''; editNotes = '';

  filterOpts = [
    {v:'all' as const,l:'All'}, {v:'active' as const,l:'Active'}, {v:'completed' as const,l:'Done'}
  ];
  priorityChips = [
    {v:'all',l:'All'},{v:'high',l:'🔴 High'},{v:'medium',l:'🟡 Med'},{v:'low',l:'🟢 Low'}
  ];
  categoryChips = [
    {v:'work',l:'💼 Work'},{v:'personal',l:'👤 Personal'},{v:'finance',l:'💰 Finance'},{v:'health',l:'🏃 Health'}
  ];

  private filtered = computed(() => {
    const q = this.searchQuery.toLowerCase();
    return this.svc.getTasks().filter(t => {
      const mSearch = !q || t.title.toLowerCase().includes(q)
        || t.description.toLowerCase().includes(q)
        || (t.tags||[]).some(tag => tag.includes(q));
      const mPriority = this.priorityFilter === 'all' || t.priority === this.priorityFilter;
      const mCat = this.catFilter === 'all' || t.category === this.catFilter;
      return mSearch && mPriority && mCat;
    });
  });

  private sorted = computed(() =>
    [...this.filtered()].sort((a,b) => {
      switch (this.sortKey) {
        case 'priority': return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
        case 'title':    return a.title.localeCompare(b.title);
        case 'dueDate':  return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
        case 'status':   return a.status.localeCompare(b.status);
        default:         return 0;
      }
    })
  );

  activeTasks    = computed(() => this.sorted().filter(t => !t.completed &&
    (this.filterStatus() === 'all' || this.filterStatus() === 'active')));
  completedTasks = computed(() => this.sorted().filter(t => t.completed &&
    (this.filterStatus() === 'all' || this.filterStatus() === 'completed')));

  togglePriority(v: string) { this.priorityFilter = this.priorityFilter === v ? 'all' : v; }
  toggleCat(v: string)      { this.catFilter      = this.catFilter      === v ? 'all' : v; }

  toggleSelect(id: string) {
    this.selected.update(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }
  clearSelection() { this.selected.set(new Set()); }
  bulkComplete() { this.selected().forEach(id => { const t = this.svc.getTasks().find(t=>t.id===id); if(t&&!t.completed) this.svc.toggleComplete(id); }); this.selected.set(new Set()); }
  bulkDelete()   { this.selected().forEach(id => this.svc.deleteTask(id)); this.selected.set(new Set()); }

  openEdit(task: Task) {
    this.editTask.set(task);
    this.editTitle    = task.title;
    this.editDesc     = task.description;
    this.editPriority = task.priority;
    this.editStatus   = task.status;
    this.editCategory = task.category;
    this.editDueDate  = task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : '';
    this.editNotes    = task.notes || '';
  }

  saveEdit() {
    const orig = this.editTask();
    if (!orig) return;
    this.svc.updateTask({
      ...orig,
      title:       this.editTitle,
      description: this.editDesc,
      priority:    this.editPriority as Priority,
      status:      this.editStatus as any,
      category:    this.editCategory as any,
      dueDate:     this.editDueDate ? new Date(this.editDueDate) : orig.dueDate,
      notes:       this.editNotes,
      completed:   this.editStatus === 'done',
    });
    this.editTask.set(null);
  }

  closeIfBackdrop(e: MouseEvent) {
    if ((e.target as HTMLElement).classList.contains('modal-overlay')) this.editTask.set(null);
  }

  isOverdue(t: Task) { const d=new Date();d.setHours(0,0,0,0); return !t.completed && new Date(t.dueDate)<d; }
  formatDate(d: Date|string) { return new Date(d).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}); }
  subtaskDone(t: Task) { return (t.subtasks||[]).filter(s=>s.completed).length; }
  subtaskPct(t: Task)  { return t.subtasks?.length ? Math.round((this.subtaskDone(t)/t.subtasks.length)*100) : 0; }

  onDragStart(e: DragEvent, id: string) { this.draggedId=id; e.dataTransfer?.setData('text/plain',id); }
  onDragOver(e: DragEvent, id: string)  { e.preventDefault(); this.dragOverId=id; }
  onDrop(e: DragEvent, targetId: string) {
    e.preventDefault();
    const src = e.dataTransfer?.getData('text/plain');
    if (src && src !== targetId) this.svc.reorderTasks(src, targetId);
    this.draggedId=null; this.dragOverId=null;
  }
}