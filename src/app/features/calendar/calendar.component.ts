import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TaskService } from '../task/task.service';
import { Task } from '../task/task.model';

@Component({
  selector: 'app-calendar',
  standalone: true,
  imports: [CommonModule],
  styles: [`
    .cal-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:1.25rem; }
    .cal-month  { font-size:1.1rem; font-weight:700; }
    .cal-nav    { display:flex; gap:0.4rem; }

    .cal-grid   { display:grid; grid-template-columns:repeat(7,1fr); gap:3px; }
    .cal-dow    { font-size:0.65rem; color:var(--text3); text-align:center; padding:0.3rem; font-family:var(--mono); text-transform:uppercase; }

    .cal-day {
      aspect-ratio:1; border-radius:10px; padding:0.3rem;
      font-size:0.78rem; display:flex; flex-direction:column; align-items:center;
      transition:background 0.15s; position:relative; cursor:default;
      border:1px solid transparent;
    }
    .cal-day.other   { color:var(--text3); }
    .cal-day.today   { background:rgba(59,130,246,0.18); border-color:rgba(59,130,246,0.4); color:var(--accent); font-weight:700; }
    .cal-day.has-tasks { cursor:pointer; }
    .cal-day.has-tasks:hover { background:var(--surface2); border-color:var(--border2); }
    .cal-day.selected { background:var(--surface2); border-color:var(--accent); }

    .day-num { font-size:0.75rem; line-height:1; margin-bottom:2px; }
    .dots    { display:flex; gap:2px; flex-wrap:wrap; justify-content:center; max-width:100%; }
    .dot     { width:5px; height:5px; border-radius:99px; }

    .day-panel {
      background:var(--surface); border:1px solid var(--border);
      border-radius:16px; padding:1.25rem; margin-top:1rem;
      animation:fadeUp 0.2s ease;
    }
    .panel-title { font-size:0.85rem; font-weight:700; margin-bottom:0.75rem; }
    .panel-task  { display:flex; align-items:center; gap:0.6rem; padding:0.5rem 0; border-bottom:1px solid var(--border); }
    .panel-task:last-child { border:none; }
    .panel-dot   { width:8px; height:8px; border-radius:99px; flex-shrink:0; }
    .panel-title-text { font-size:0.84rem; flex:1; }
    .panel-empty { font-size:0.82rem; color:var(--text3); text-align:center; padding:1rem; }
  `],
  template: `
    <div class="card" style="max-width:680px">
      <div class="cal-header">
        <div class="cal-month">{{ monthLabel() }}</div>
        <div class="cal-nav">
          <button class="btn btn-ghost btn-sm" (click)="prevMonth()">‹</button>
          <button class="btn btn-ghost btn-sm" (click)="today()">Today</button>
          <button class="btn btn-ghost btn-sm" (click)="nextMonth()">›</button>
        </div>
      </div>

      <div class="cal-grid">
        @for (d of daysOfWeek; track d) {
          <div class="cal-dow">{{ d }}</div>
        }
        @for (day of calDays(); track day.iso) {
          <div class="cal-day"
            [class.other]="!day.curMonth"
            [class.today]="day.isToday"
            [class.has-tasks]="day.tasks.length > 0"
            [class.selected]="selectedDay() === day.iso"
            (click)="day.tasks.length > 0 ? selectedDay.set(day.iso) : null"
          >
            <span class="day-num">{{ day.num }}</span>
            <div class="dots">
              @for (t of day.tasks.slice(0,4); track t.id) {
                <span class="dot" [style.background]="pColor(t.priority)"></span>
              }
            </div>
          </div>
        }
      </div>
    </div>

    @if (selectedDay()) {
      <div class="day-panel">
        <div class="panel-title">
          📅 Tasks due on {{ fmtSelected() }}
          <button class="btn btn-ghost btn-xs" style="float:right" (click)="selectedDay.set(null)">✕</button>
        </div>
        @if (selectedTasks().length === 0) {
          <div class="panel-empty">No tasks for this day</div>
        }
        @for (t of selectedTasks(); track t.id) {
          <div class="panel-task">
            <span class="panel-dot" [style.background]="pColor(t.priority)"></span>
            <span class="panel-title-text" [style.text-decoration]="t.completed?'line-through':''">{{ t.title }}</span>
            <span class="badge badge-{{t.priority}}">{{ t.priority }}</span>
            <span class="badge badge-{{t.status}}">{{ t.status }}</span>
          </div>
        }
      </div>
    }
  `
})
export class CalendarComponent {
  svc = inject(TaskService);

  viewDate  = signal(new Date());
  selectedDay = signal<string|null>(null);
  daysOfWeek = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

  monthLabel = computed(() =>
    this.viewDate().toLocaleDateString('en-US',{month:'long',year:'numeric'})
  );

  calDays = computed(() => {
    const vd    = this.viewDate();
    const year  = vd.getFullYear();
    const month = vd.getMonth();
    const first = new Date(year, month, 1);
    const last  = new Date(year, month+1, 0);
    const today = new Date(); today.setHours(0,0,0,0);
    const tasks = this.svc.getTasks();

    const days = [];
    // Pad start
    for (let i = 0; i < first.getDay(); i++) {
      const d = new Date(year, month, -first.getDay()+i+1);
      days.push(this.makeDay(d, false, today, tasks));
    }
    for (let i = 1; i <= last.getDate(); i++) {
      const d = new Date(year, month, i);
      days.push(this.makeDay(d, true, today, tasks));
    }
    // Pad end to full weeks
    while (days.length % 7 !== 0) {
      const d: Date = new Date(year, month+1, days.length - last.getDate() - first.getDay() + 1);
      days.push(this.makeDay(d, false, today, tasks));
    }
    return days;
  });

  makeDay(d: Date, curMonth: boolean, today: Date, tasks: Task[]) {
    const iso = d.toISOString().split('T')[0];
    return {
      num: d.getDate(), iso, curMonth,
      isToday: d.getTime() === today.getTime(),
      tasks: tasks.filter(t => new Date(t.dueDate).toISOString().split('T')[0] === iso)
    };
  }

  selectedTasks = computed(() => {
    if (!this.selectedDay()) return [];
    return this.svc.getTasks().filter(t => new Date(t.dueDate).toISOString().split('T')[0] === this.selectedDay());
  });

  fmtSelected() {
    if (!this.selectedDay()) return '';
    return new Date(this.selectedDay()!).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
  }

  prevMonth() { this.viewDate.update(d => new Date(d.getFullYear(), d.getMonth()-1, 1)); this.selectedDay.set(null); }
  nextMonth() { this.viewDate.update(d => new Date(d.getFullYear(), d.getMonth()+1, 1)); this.selectedDay.set(null); }
  today()     { this.viewDate.set(new Date()); this.selectedDay.set(null); }

  pColor(p: string) { return p==='high'?'#ef4444':p==='medium'?'#f59e0b':'#10b981'; }
}