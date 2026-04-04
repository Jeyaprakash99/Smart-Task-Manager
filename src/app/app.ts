import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TaskService } from './features/task/task.service';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { TaskListComponent } from './features/task/task-list/task-list.component';
import { TaskFormComponent } from './features/task/task-form/task-form.component';
import { KanbanComponent } from './features/kanban/kanban.component';
import { CalendarComponent } from './features/calendar/calendar.component';
import { AiSuggestionsComponent } from './features/ai-suggestions/ai-suggestions.component';
import { AnalyticsComponent } from './features/analytics/analytics.component';

export type Page = 'dashboard' | 'tasks' | 'kanban' | 'calendar' | 'ai-suggestions' | 'analytics';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    DashboardComponent,
    TaskListComponent,
    TaskFormComponent,
    KanbanComponent,
    CalendarComponent,
    AiSuggestionsComponent,
    AnalyticsComponent,
  ],
  styles: [`
    :host { display:block; }
    .app-layout { display:flex; min-height:100vh; }
    .sidebar {
      width:220px; flex-shrink:0; background:var(--surface);
      border-right:1px solid var(--border); display:flex; flex-direction:column;
      position:sticky; top:0; height:100vh; overflow-y:auto;
    }
    .sidebar-logo {
      padding:1.25rem 1rem 1rem; border-bottom:1px solid var(--border);
      display:flex; align-items:center; gap:0.65rem;
    }
    .logo-mark {
      width:32px; height:32px; border-radius:8px; flex-shrink:0;
      background:linear-gradient(135deg,#3b82f6,#6366f1);
      display:flex; align-items:center; justify-content:center; font-size:1rem;
    }
    .logo-text { font-size:1rem; font-weight:800; letter-spacing:-0.03em; }
    .logo-sub  { font-size:0.62rem; color:var(--text3); font-family:var(--mono); }
    .sidebar-nav { padding:0.6rem 0.5rem; flex:1; }
    .nav-label {
      font-size:0.6rem; color:var(--text3); text-transform:uppercase;
      letter-spacing:0.1em; padding:0.5rem 0.75rem 0.25rem; font-family:var(--mono);
    }
    .nav-item {
      display:flex; align-items:center; gap:0.6rem;
      padding:0.52rem 0.75rem; border-radius:8px; border:none; width:100%;
      background:transparent; color:var(--text2); font-family:var(--font);
      font-size:0.84rem; font-weight:500; cursor:pointer; transition:all 0.18s; text-align:left;
    }
    .nav-item:hover  { background:var(--surface2); color:var(--text1); }
    .nav-item.active { background:rgba(59,130,246,0.15); color:var(--accent); }
    .nav-icon { font-size:0.95rem; width:18px; text-align:center; flex-shrink:0; }
    .nav-badge {
      margin-left:auto; background:var(--danger); color:#fff;
      font-size:0.62rem; font-weight:700; padding:0.1rem 0.38rem;
      border-radius:99px; font-family:var(--mono);
    }
    .sidebar-footer {
      padding:1rem 0.75rem; border-top:1px solid var(--border);
      display:flex; flex-direction:column; gap:0.4rem;
    }
    .main-content { flex:1; min-width:0; display:flex; flex-direction:column; }
    .topbar {
      padding:0.9rem 1.5rem; border-bottom:1px solid var(--border);
      display:flex; align-items:center; gap:1rem;
      background:rgba(8,15,26,0.85); backdrop-filter:blur(12px);
      position:sticky; top:0; z-index:50;
    }
    .topbar-title { font-size:1.05rem; font-weight:700; }
    .topbar-right { margin-left:auto; display:flex; align-items:center; gap:0.6rem; }
    .progress-mini {
      height:3px; background:var(--surface3); border-radius:99px; overflow:hidden; margin:0;
    }
    .progress-fill {
      height:100%; background:linear-gradient(90deg,var(--accent),var(--success));
      border-radius:99px; transition:width 0.6s cubic-bezier(0.4,0,0.2,1);
    }
    .chip {
      display:inline-flex; align-items:center; gap:0.3rem;
      padding:0.3rem 0.65rem; border-radius:99px; font-size:0.72rem; font-weight:600;
      background:var(--surface2); border:1px solid var(--border); font-family:var(--mono);
    }
    .chip-dot { width:6px; height:6px; border-radius:99px; }
    .page { padding:1.5rem; }
    @media(max-width:768px){
      .sidebar{width:56px;}
      .logo-text,.logo-sub,.nav-item span,.nav-badge,.nav-label{display:none;}
      .nav-item{justify-content:center;padding:0.6rem;}
      .sidebar-footer .btn span{display:none;}
    }
  `],
  template: `
    <div class="app-layout">

      <!-- Sidebar -->
      <aside class="sidebar">
        <div class="sidebar-logo">
          <div class="logo-mark">✦</div>
          <div>
            <div class="logo-text">TaskFlow</div>
            <div class="logo-sub">PRO</div>
          </div>
        </div>

        <nav class="sidebar-nav">
          <div class="nav-label">Main</div>
          @for (item of navItems; track item.page) {
            <button
              class="nav-item"
              [class.active]="currentPage() === item.page"
              (click)="navigate(item.page)"
            >
              <span class="nav-icon">{{ item.icon }}</span>
              <span>{{ item.label }}</span>
              @if (item.page === 'tasks' && svc.overdueCount() > 0) {
                <span class="nav-badge">{{ svc.overdueCount() }}</span>
              }
            </button>
          }

          <div class="nav-label" style="margin-top:0.75rem">Actions</div>
          <button class="nav-item" (click)="showAddModal.set(true)">
            <span class="nav-icon">➕</span>
            <span>Add Task</span>
          </button>
          <button class="nav-item" (click)="exportDocx()">
            <span class="nav-icon">📄</span>
            <span>Export DOCX</span>
          </button>
          <button class="nav-item" (click)="exportJson()">
            <span class="nav-icon">💾</span>
            <span>Export JSON</span>
          </button>
        </nav>

        <div class="sidebar-footer">
          <div class="chip">
            <span class="chip-dot" style="background:var(--success)"></span>
            <span>{{ svc.doneCount() }}/{{ svc.totalCount() }} done</span>
          </div>
        </div>
      </aside>

      <!-- Main -->
      <div class="main-content">

        <!-- Topbar -->
        <header class="topbar">
          <div class="topbar-title">{{ pageTitle() }}</div>
          <div class="topbar-right">
            <span style="font-size:0.78rem;color:var(--text3);font-family:var(--mono)">
              {{ completionPercent() }}% complete
            </span>
            <button class="btn btn-primary btn-sm" (click)="showAddModal.set(true)">
              + New Task
            </button>
          </div>
        </header>

        <!-- Progress strip -->
        <div class="progress-mini">
          <div class="progress-fill" [style.width.%]="completionPercent()"></div>
        </div>

        <!-- Pages -->
        <div class="page">
          @switch (currentPage()) {
            @case ('dashboard')      { <app-dashboard /> }
            @case ('tasks')          { <app-task-list /> }
            @case ('kanban')         { <app-kanban /> }
            @case ('calendar')       { <app-calendar /> }
            @case ('ai-suggestions') { <app-ai-suggestions /> }
            @case ('analytics')      { <app-analytics /> }
          }
        </div>
      </div>
    </div>

    <!-- Add Task Modal -->
    @if (showAddModal()) {
      <div class="modal-overlay" (click)="closeIfBackdrop($event)">
        <div class="modal">
          <div class="modal-header">
            <span class="modal-title">New Task</span>
            <button class="btn btn-ghost btn-sm btn-icon" (click)="showAddModal.set(false)">✕</button>
          </div>
          <app-task-form (taskSaved)="showAddModal.set(false)" />
        </div>
      </div>
    }
  `
})
export class App {
  svc = inject(TaskService);
  currentPage = signal<Page>('dashboard');
  showAddModal = signal(false);

  navItems: { page: Page; icon: string; label: string }[] = [
    { page: 'dashboard',      icon: '📊', label: 'Dashboard'      },
    { page: 'tasks',          icon: '✅', label: 'All Tasks'       },
    { page: 'kanban',         icon: '🗂️', label: 'Kanban'          },
    { page: 'calendar',       icon: '📅', label: 'Calendar'        },
    { page: 'ai-suggestions', icon: '✦',  label: 'AI Suggestions' },
    { page: 'analytics',      icon: '◈',  label: 'Analytics'      },
  ];

  pageTitle = computed(() => {
    const map: Record<Page, string> = {
      dashboard:        'Dashboard',
      tasks:            'All Tasks',
      kanban:           'Kanban Board',
      calendar:         'Calendar',
      'ai-suggestions': 'AI Suggestions',
      analytics:        'Analytics',
    };
    return map[this.currentPage()];
  });

  completionPercent = computed(() => {
    const total = this.svc.totalCount();
    return total > 0 ? Math.round((this.svc.doneCount() / total) * 100) : 0;
  });

  navigate(page: Page) { this.currentPage.set(page); }

  closeIfBackdrop(e: MouseEvent) {
    if ((e.target as HTMLElement).classList.contains('modal-overlay')) {
      this.showAddModal.set(false);
    }
  }

  exportJson() {
    const data = JSON.stringify(this.svc.getTasks(), null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = Object.assign(document.createElement('a'), { href: url, download: 'taskflow-export.json' });
    a.click(); URL.revokeObjectURL(url);
  }

  exportDocx() {
    const tasks = this.svc.getTasks();
    const rows  = tasks.map(t =>
      `<tr>
        <td>${t.title}</td>
        <td>${t.priority.toUpperCase()}</td>
        <td>${t.category}</td>
        <td>${t.status}</td>
        <td>${new Date(t.dueDate).toLocaleDateString()}</td>
        <td>${t.completed ? '✓ Done' : 'Pending'}</td>
      </tr>`
    ).join('');

    const html = `
      <html><head><meta charset="utf-8">
      <style>
        body{font-family:Arial,sans-serif;padding:2rem;color:#111}
        h1{font-size:1.6rem;margin-bottom:0.25rem}
        .meta{font-size:0.8rem;color:#666;margin-bottom:1.5rem}
        table{width:100%;border-collapse:collapse;font-size:0.85rem}
        th{background:#1e3a5f;color:#fff;padding:0.5rem 0.75rem;text-align:left}
        td{padding:0.45rem 0.75rem;border-bottom:1px solid #e2e8f0}
        tr:nth-child(even) td{background:#f8fafc}
      </style></head>
      <body>
        <h1>TaskFlow — Task Report</h1>
        <div class="meta">Generated: ${new Date().toLocaleString()} · Total: ${tasks.length} tasks</div>
        <table>
          <thead><tr><th>Title</th><th>Priority</th><th>Category</th><th>Status</th><th>Due Date</th><th>State</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </body></html>`;

    const blob = new Blob([html], { type: 'application/msword' });
    const url  = URL.createObjectURL(blob);
    const a    = Object.assign(document.createElement('a'), { href: url, download: 'taskflow-report.doc' });
    a.click(); URL.revokeObjectURL(url);
  }
}