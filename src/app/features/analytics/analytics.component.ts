import { Component, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TaskService } from '../task/task.service';

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './analytics.component.html',
  styleUrls: ['./analytics.component.css'],
})
export class AnalyticsComponent {
  private taskService = inject(TaskService);
  tasks = computed(() => this.taskService.getTasks());
  total = computed(() => this.tasks().length);
  completed = computed(() => this.tasks().filter((t) => t.status === 'done').length);
  inProgress = computed(() => this.tasks().filter((t) => t.status === 'in-progress').length);
  todo = computed(() => this.tasks().filter((t) => t.status === 'todo').length);
  completionRate = computed(() => this.total() > 0 ? Math.round((this.completed() / this.total()) * 100) : 0);
  overdue = computed(() => {
    const now = new Date(); now.setHours(0,0,0,0);
    return this.tasks().filter((t) => t.dueDate && new Date(t.dueDate) < now && t.status !== 'done').length;
  });
  byPriority = computed(() => {
    const tasks = this.tasks(); const total = tasks.length || 1;
    return ['high','medium','low'].map((p) => {
      const count = tasks.filter((t) => t.priority === p).length;
      return { label: p, count, pct: Math.round((count/total)*100), color: ({high:'#ef4444',medium:'#f59e0b',low:'#22c55e'} as Record<string,string>)[p] };
    });
  });
  byCategory = computed(() => {
    const tasks = this.tasks(); const map: Record<string,number> = {};
    tasks.forEach((t) => { const cat = t.category || 'other'; map[cat] = (map[cat]||0)+1; });
    const total = tasks.length || 1;
    const colors = ['#3b82f6','#6366f1','#8b5cf6','#ec4899','#f59e0b','#22c55e'];
    return Object.entries(map).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([label,count],i)=>({ label, count, pct: Math.round((count/total)*100), color: colors[i] }));
  });
  recentActivity = computed(() => this.tasks().slice().sort((a,b)=>new Date(b.createdAt).getTime()-new Date(a.createdAt).getTime()).slice(0,5));
  statusColor(status: string): string { return ({done:'#22c55e','in-progress':'#3b82f6',todo:'#64748b'} as Record<string,string>)[status]??'#64748b'; }
  statusLabel(status: string): string { return ({done:'Done','in-progress':'In Progress',todo:'To Do'} as Record<string,string>)[status]??status; }
  circumference = 2 * Math.PI * 40;
  dashOffset = computed(() => this.circumference * (1 - this.completionRate() / 100));
}
