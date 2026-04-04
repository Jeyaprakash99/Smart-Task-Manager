import { Component, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TaskService } from '../task/task.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  styles: [`
    .stats-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:1rem; margin-bottom:1.5rem; }
    .stat-card {
      background:var(--surface); border:1px solid var(--border);
      border-radius:16px; padding:1.1rem 1.25rem; position:relative; overflow:hidden;
    }
    .stat-card::before {
      content:''; position:absolute; top:0; left:0; right:0; height:3px;
      background:var(--c, var(--accent));
    }
    .stat-icon { font-size:1.6rem; opacity:0.15; position:absolute; right:1rem; top:50%; transform:translateY(-50%); }
    .stat-label { font-size:0.67rem; color:var(--text3); text-transform:uppercase; letter-spacing:0.09em; font-family:var(--mono); }
    .stat-value { font-size:2rem; font-weight:800; line-height:1; margin:0.35rem 0 0.2rem; font-family:var(--mono); color:var(--c, var(--text1)); }
    .stat-sub   { font-size:0.7rem; color:var(--text2); }

    .row-2 { display:grid; grid-template-columns:1fr 1fr; gap:1rem; margin-bottom:1rem; }
    .row-3 { display:grid; grid-template-columns:1fr 1fr 1fr; gap:1rem; margin-bottom:1rem; }

    .section-title { font-size:0.68rem; font-weight:700; text-transform:uppercase; letter-spacing:0.1em; color:var(--text3); font-family:var(--mono); margin-bottom:0.85rem; }

    /* Priority donut */
    .donut-wrap { display:flex; align-items:center; gap:1.25rem; }
    .donut-svg  { flex-shrink:0; }
    .donut-legend { display:flex; flex-direction:column; gap:0.5rem; }
    .legend-row { display:flex; align-items:center; gap:0.5rem; font-size:0.78rem; }
    .legend-dot { width:10px; height:10px; border-radius:99px; flex-shrink:0; }
    .legend-val { margin-left:auto; font-family:var(--mono); font-weight:700; font-size:0.8rem; padding-left:0.75rem; }

    /* Category bars */
    .cat-row { display:flex; align-items:center; gap:0.75rem; margin-bottom:0.55rem; }
    .cat-name { font-size:0.78rem; width:68px; flex-shrink:0; text-transform:capitalize; }
    .cat-bar-wrap { flex:1; height:8px; background:var(--surface2); border-radius:99px; overflow:hidden; }
    .cat-bar { height:100%; border-radius:99px; transition:width 0.5s cubic-bezier(0.4,0,0.2,1); }
    .cat-count { font-size:0.72rem; font-family:var(--mono); color:var(--text2); width:24px; text-align:right; }

    /* Weekly activity */
    .week-chart { display:flex; align-items:flex-end; gap:0.4rem; height:72px; }
    .week-col   { flex:1; display:flex; flex-direction:column; align-items:center; gap:0.3rem; }
    .week-bar   { width:100%; border-radius:4px 4px 0 0; background:var(--accent); opacity:0.7; min-height:4px; transition:height 0.4s; }
    .week-label { font-size:0.62rem; color:var(--text3); font-family:var(--mono); }

    /* Recent tasks */
    .recent-item { display:flex; align-items:center; gap:0.75rem; padding:0.6rem 0; border-bottom:1px solid var(--border); }
    .recent-item:last-child { border-bottom:none; }
    .recent-dot { width:8px; height:8px; border-radius:99px; flex-shrink:0; }
    .recent-title { font-size:0.84rem; flex:1; }
    .recent-date  { font-size:0.7rem; color:var(--text3); font-family:var(--mono); }

    /* Completion ring */
    .ring-wrap { display:flex; align-items:center; justify-content:center; flex-direction:column; padding:0.5rem 0; }
    .ring-label { font-size:0.7rem; color:var(--text3); margin-top:0.5rem; font-family:var(--mono); }

    @media(max-width:900px){ .stats-grid{grid-template-columns:repeat(2,1fr)} .row-3{grid-template-columns:1fr 1fr} }
    @media(max-width:600px){ .row-2,.row-3{grid-template-columns:1fr} }
  `],
  template: `
    <!-- Stats Row -->
    <div class="stats-grid">
      <div class="stat-card" style="--c:#3b82f6">
        <div class="stat-label">Total Tasks</div>
        <div class="stat-value">{{ svc.totalCount() }}</div>
        <div class="stat-sub">All time</div>
        <div class="stat-icon">📋</div>
      </div>
      <div class="stat-card" style="--c:#10b981">
        <div class="stat-label">Completed</div>
        <div class="stat-value">{{ svc.doneCount() }}</div>
        <div class="stat-sub">{{ completionPct() }}% rate</div>
        <div class="stat-icon">✅</div>
      </div>
      <div class="stat-card" style="--c:#f59e0b">
        <div class="stat-label">In Progress</div>
        <div class="stat-value">{{ inProgressCount() }}</div>
        <div class="stat-sub">Active work</div>
        <div class="stat-icon">⚡</div>
      </div>
      <div class="stat-card" style="--c:#ef4444">
        <div class="stat-label">Overdue</div>
        <div class="stat-value">{{ svc.overdueCount() }}</div>
        <div class="stat-sub">Need attention</div>
        <div class="stat-icon">⚠️</div>
      </div>
    </div>

    <!-- Row 2: Completion ring + Category bars + Weekly -->
    <div class="row-3">

      <!-- Completion ring -->
      <div class="card">
        <div class="section-title">Completion</div>
        <div class="ring-wrap">
          <svg width="110" height="110" viewBox="0 0 110 110">
            <circle cx="55" cy="55" r="44" fill="none" stroke="var(--surface2)" stroke-width="10"/>
            <circle cx="55" cy="55" r="44" fill="none" stroke="var(--accent)" stroke-width="10"
              stroke-linecap="round"
              [attr.stroke-dasharray]="276.5"
              [attr.stroke-dashoffset]="276.5 * (1 - completionPct() / 100)"
              transform="rotate(-90 55 55)"
              style="transition:stroke-dashoffset 0.6s cubic-bezier(0.4,0,0.2,1)"
            />
            <text x="55" y="50" text-anchor="middle" fill="var(--text1)" font-size="18" font-weight="800" font-family="JetBrains Mono">{{ completionPct() }}%</text>
            <text x="55" y="66" text-anchor="middle" fill="var(--text3)" font-size="9" font-family="JetBrains Mono">DONE</text>
          </svg>
          <div class="ring-label">{{ svc.doneCount() }} of {{ svc.totalCount() }} tasks</div>
        </div>
      </div>

      <!-- Category breakdown -->
      <div class="card">
        <div class="section-title">By Category</div>
        @for (cat of categoryStats(); track cat.name) {
          <div class="cat-row">
            <span class="cat-name">{{ cat.name }}</span>
            <div class="cat-bar-wrap">
              <div class="cat-bar" [style.width.%]="cat.pct" [style.background]="cat.color"></div>
            </div>
            <span class="cat-count">{{ cat.count }}</span>
          </div>
        }
      </div>

      <!-- Priority donut -->
      <div class="card">
        <div class="section-title">By Priority</div>
        <div class="donut-wrap">
          <svg class="donut-svg" width="90" height="90" viewBox="0 0 90 90">
            @for (seg of donutSegments(); track seg.label) {
              <circle cx="45" cy="45" r="30" fill="none"
                [attr.stroke]="seg.color"
                stroke-width="18"
                [attr.stroke-dasharray]="seg.dash + ' ' + (188.5 - seg.dash)"
                [attr.stroke-dashoffset]="seg.offset"
                transform="rotate(-90 45 45)"
              />
            }
            <circle cx="45" cy="45" r="21" fill="var(--surface)"/>
          </svg>
          <div class="donut-legend">
            @for (seg of donutSegments(); track seg.label) {
              <div class="legend-row">
                <span class="legend-dot" [style.background]="seg.color"></span>
                <span style="color:var(--text2)">{{ seg.label }}</span>
                <span class="legend-val" [style.color]="seg.color">{{ seg.count }}</span>
              </div>
            }
          </div>
        </div>
      </div>
    </div>

    <!-- Row 3: Weekly activity + Recent tasks -->
    <div class="row-2">

      <!-- Weekly activity -->
      <div class="card">
        <div class="section-title">Weekly Activity (Due this week)</div>
        <div class="week-chart">
          @for (day of weekActivity(); track day.label) {
            <div class="week-col">
              <div class="week-bar" [style.height.px]="day.height" [style.opacity]="day.isToday ? 1 : 0.55" [style.background]="day.isToday ? 'var(--accent)' : 'var(--accent2)'"></div>
              <span class="week-label">{{ day.label }}</span>
            </div>
          }
        </div>
      </div>

      <!-- Recent tasks -->
      <div class="card">
        <div class="section-title">Recently Added</div>
        @if (recentTasks().length === 0) {
          <div style="color:var(--text3);font-size:0.82rem;text-align:center;padding:1rem 0">No tasks yet</div>
        }
        @for (t of recentTasks(); track t.id) {
          <div class="recent-item">
            <span class="recent-dot" [style.background]="priorityColor(t.priority)"></span>
            <span class="recent-title">{{ t.title }}</span>
            <span class="recent-date">{{ formatDate(t.createdAt) }}</span>
          </div>
        }
      </div>
    </div>
  `
})
export class DashboardComponent {
  svc = inject(TaskService);

  completionPct  = computed(() => {
    const t = this.svc.totalCount();
    return t > 0 ? Math.round((this.svc.doneCount() / t) * 100) : 0;
  });

  inProgressCount = computed(() =>
    this.svc.getTasks().filter(t => t.status === 'in-progress').length
  );

  categoryStats = computed(() => {
    const tasks = this.svc.getTasks();
    const cats = ['work','personal','finance','health','other'] as const;
    const colors: Record<string,string> = {
      work:'#3b82f6', personal:'#818cf8', finance:'#f59e0b', health:'#10b981', other:'#64748b'
    };
    const max = Math.max(1, ...cats.map(c => tasks.filter(t => t.category === c).length));
    return cats.map(c => ({
      name: c, color: colors[c],
      count: tasks.filter(t => t.category === c).length,
      pct: Math.round((tasks.filter(t => t.category === c).length / max) * 100)
    }));
  });

  donutSegments = computed(() => {
    const tasks = this.svc.getTasks();
    const total = tasks.length || 1;
    const data = [
      { label:'High',   color:'#ef4444', count: tasks.filter(t=>t.priority==='high').length },
      { label:'Medium', color:'#f59e0b', count: tasks.filter(t=>t.priority==='medium').length },
      { label:'Low',    color:'#10b981', count: tasks.filter(t=>t.priority==='low').length },
    ];
    const circ = 188.5;
    let offset = 0;
    return data.map(d => {
      const dash = (d.count / total) * circ;
      const seg  = { ...d, dash, offset: circ - offset };
      offset += dash;
      return seg;
    });
  });

  weekActivity = computed(() => {
    const tasks  = this.svc.getTasks();
    const days   = ['S','M','T','W','T','F','S'];
    const today  = new Date();
    return days.map((label, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() - today.getDay() + i);
      const count = tasks.filter(t => {
        const td = new Date(t.dueDate);
        return td.toDateString() === d.toDateString();
      }).length;
      return { label, count, height: Math.max(4, count * 18), isToday: d.toDateString() === today.toDateString() };
    });
  });

  recentTasks = computed(() =>
    [...this.svc.getTasks()]
      .sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5)
  );

  priorityColor(p: string) { return p==='high'?'#ef4444':p==='medium'?'#f59e0b':'#10b981'; }
  formatDate(d: Date | string) { return new Date(d).toLocaleDateString('en-GB',{day:'2-digit',month:'short'}); }
}