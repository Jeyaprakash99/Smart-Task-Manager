import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TaskService } from '../task/task.service';
import { Category, Priority, Task } from '../task/task.model';
import { v4 as uuidv4 } from 'uuid';

export interface AISuggestion {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  category: Category;
  estimatedTime: string;
  reasoning: string;
  accepted: boolean;
}

const VALID_CATEGORIES: Category[] = ['work','personal','finance','health','other'];
const VALID_PRIORITIES: Priority[] = ['low','medium','high'];
function toCategory(val: string): Category { return VALID_CATEGORIES.includes(val as Category) ? (val as Category) : 'other'; }
function toPriority(val: string): Priority { return VALID_PRIORITIES.includes(val as Priority) ? (val as Priority) : 'medium'; }

@Component({
  selector: 'app-ai-suggestions',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styles: [`
    .ai-panel { padding:2rem; max-width:1000px; margin:0 auto; }
    .ai-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:1.75rem; gap:1rem; flex-wrap:wrap; }
    .ai-header-left { display:flex; align-items:center; gap:0.85rem; }
    .ai-icon { width:40px; height:40px; background:linear-gradient(135deg,#3b82f6,#6366f1); border-radius:10px; display:flex; align-items:center; justify-content:center; font-size:1.1rem; color:#fff; flex-shrink:0; }
    .ai-title { font-size:1.2rem; font-weight:700; margin:0; color:var(--text1,#f1f5f9); letter-spacing:-0.02em; }
    .ai-subtitle { font-size:0.78rem; color:var(--text3,#64748b); margin:0.1rem 0 0; }
    .btn-add-tasks { padding:0.5rem 1.1rem; background:linear-gradient(135deg,#3b82f6,#6366f1); color:#fff; border:none; border-radius:8px; font-size:0.84rem; font-weight:600; cursor:pointer; transition:opacity 0.15s; }
    .btn-add-tasks:hover { opacity:0.85; }
    .prompt-area { display:flex; gap:0.75rem; align-items:flex-end; margin-bottom:1.5rem; }
    .prompt-input { flex:1; background:var(--surface2,#1e293b); border:1.5px solid var(--border,#334155); border-radius:10px; color:var(--text1,#f1f5f9); font-size:0.9rem; padding:0.75rem 1rem; resize:none; font-family:inherit; transition:border-color 0.18s; line-height:1.5; }
    .prompt-input:focus { outline:none; border-color:#3b82f6; }
    .prompt-input::placeholder { color:var(--text3,#64748b); }
    .btn-generate { padding:0.7rem 1.4rem; background:linear-gradient(135deg,#3b82f6,#6366f1); color:#fff; border:none; border-radius:10px; font-size:0.88rem; font-weight:600; cursor:pointer; transition:opacity 0.15s; white-space:nowrap; display:flex; align-items:center; gap:0.4rem; height:44px; }
    .btn-generate:disabled { opacity:0.45; cursor:not-allowed; }
    .btn-generate:not(:disabled):hover { opacity:0.85; }
    .spinner { width:14px; height:14px; border:2px solid rgba(255,255,255,0.3); border-top-color:#fff; border-radius:50%; animation:spin 0.7s linear infinite; display:inline-block; }
    @keyframes spin { to { transform:rotate(360deg); } }
    .error-msg { background:rgba(239,68,68,0.1); border:1px solid rgba(239,68,68,0.3); color:#f87171; border-radius:8px; padding:0.75rem 1rem; font-size:0.85rem; margin-bottom:1.25rem; }
    .suggestions-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(220px,1fr)); gap:1rem; }
    .suggestion-card { background:var(--surface2,#1e293b); border:1.5px solid var(--border,#334155); border-radius:12px; padding:1.1rem; display:flex; flex-direction:column; gap:0.55rem; transition:border-color 0.18s, transform 0.15s; }
    .suggestion-card:hover { transform:translateY(-2px); border-color:#3b82f6; }
    .suggestion-card.accepted { border-color:#22c55e; background:rgba(34,197,94,0.06); }
    .card-top { display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap; }
    .priority-dot { width:8px; height:8px; border-radius:50%; flex-shrink:0; }
    .category-tag { font-size:0.68rem; font-weight:600; letter-spacing:0.05em; text-transform:uppercase; color:var(--text3,#64748b); background:var(--surface1,#0f172a); padding:0.15rem 0.45rem; border-radius:4px; }
    .time-tag { font-size:0.7rem; color:var(--text3,#64748b); margin-left:auto; }
    .card-title { font-size:0.95rem; font-weight:700; color:var(--text1,#f1f5f9); margin:0; line-height:1.3; letter-spacing:-0.01em; }
    .card-desc { font-size:0.8rem; color:var(--text2,#94a3b8); margin:0; line-height:1.5; }
    .card-reasoning { font-size:0.75rem; color:var(--text3,#64748b); margin:0; line-height:1.4; border-left:2px solid #3b82f640; padding-left:0.5rem; }
    .card-footer { display:flex; align-items:center; justify-content:space-between; margin-top:auto; padding-top:0.4rem; }
    .priority-badge { font-size:0.72rem; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; }
    .btn-accept { padding:0.3rem 0.75rem; background:transparent; border:1.5px solid var(--border,#334155); border-radius:6px; color:var(--text2,#94a3b8); font-size:0.75rem; font-weight:600; cursor:pointer; transition:all 0.15s; }
    .btn-accept:hover { border-color:#3b82f6; color:#3b82f6; }
    .accepted .btn-accept { border-color:#22c55e; color:#22c55e; }
    .skeleton { animation:pulse 1.4s ease-in-out infinite; }
    @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.45} }
    .sk-line { background:var(--border,#334155); border-radius:4px; height:12px; margin:4px 0; }
    .sk-title { height:16px; width:80%; }
    .sk-desc { width:100%; }
    .sk-desc.short { width:60%; }
    .sk-meta { display:flex; gap:0.5rem; margin-top:4px; }
    .sk-chip { height:20px; width:60px; border-radius:4px; background:var(--border,#334155); }
    .idle-state { text-align:center; padding:3rem 1rem; color:var(--text3,#64748b); font-size:0.88rem; line-height:1.6; }
    .idle-icon { font-size:2rem; margin-bottom:0.75rem; background:linear-gradient(135deg,#3b82f6,#6366f1); -webkit-background-clip:text; -webkit-text-fill-color:transparent; background-clip:text; }
    .empty-state { text-align:center; padding:2rem; color:#22c55e; font-size:0.88rem; font-weight:600; }
  `],
  template: `
    <section class="ai-panel">
      <div class="ai-header">
        <div class="ai-header-left">
          <div class="ai-icon">✦</div>
          <div>
            <h2 class="ai-title">AI Task Suggestions</h2>
            <p class="ai-subtitle">Describe your goal and let AI plan your tasks</p>
          </div>
        </div>
        @if (acceptedCount() > 0) {
          <button class="btn-add-tasks" (click)="addAcceptedTasks()">
            Add {{ acceptedCount() }} task{{ acceptedCount() > 1 ? 's' : '' }} →
          </button>
        }
      </div>

      <div class="prompt-area">
        <textarea class="prompt-input" [(ngModel)]="promptValue" placeholder="e.g. I need to launch a new product next month, help me plan the key tasks..." rows="3"></textarea>
        <button class="btn-generate" (click)="generateSuggestions()" [disabled]="isLoading() || !promptValue.trim()">
          @if (isLoading()) { <span class="spinner"></span> Thinking... }
          @else { ✦ Generate }
        </button>
      </div>

      @if (error()) {
        <div class="error-msg">⚠ {{ error() }}</div>
      }

      @if (isLoading()) {
        <div class="suggestions-grid">
          @for (i of [1,2,3,4]; track i) {
            <div class="suggestion-card skeleton">
              <div class="sk-line sk-title"></div>
              <div class="sk-line sk-desc"></div>
              <div class="sk-line sk-desc short"></div>
              <div class="sk-meta"><div class="sk-chip"></div><div class="sk-chip"></div></div>
            </div>
          }
        </div>
      }

      @if (!isLoading() && suggestions().length > 0) {
        <div class="suggestions-grid">
          @for (s of suggestions(); track s.id) {
            <div class="suggestion-card" [class.accepted]="s.accepted">
              <div class="card-top">
                <span class="priority-dot" [style.background]="priorityColor(s.priority)"></span>
                <span class="category-tag">{{ s.category }}</span>
                <span class="time-tag">⏱ {{ s.estimatedTime }}</span>
              </div>
              <h3 class="card-title">{{ s.title }}</h3>
              <p class="card-desc">{{ s.description }}</p>
              <p class="card-reasoning">💡 {{ s.reasoning }}</p>
              <div class="card-footer">
                <span class="priority-badge" [style.color]="priorityColor(s.priority)">{{ s.priority }}</span>
                <button class="btn-accept" (click)="toggleAccept(s)">{{ s.accepted ? '✓ Added' : '+ Add task' }}</button>
              </div>
            </div>
          }
        </div>
      }

      @if (!isLoading() && hasGenerated() && suggestions().length === 0) {
        <div class="empty-state">All suggestions have been added to your tasks.</div>
      }

      @if (!isLoading() && !hasGenerated()) {
        <div class="idle-state">
          <div class="idle-icon">✦</div>
          <p>Describe what you want to accomplish and AI will suggest structured tasks for you.</p>
        </div>
      }
    </section>
  `
})
export class AiSuggestionsComponent {
  private taskService = inject(TaskService);

  promptValue = '';
  suggestions = signal<AISuggestion[]>([]);
  isLoading = signal(false);
  error = signal('');
  hasGenerated = signal(false);

  acceptedCount = computed(() => this.suggestions().filter((s) => s.accepted).length);

  async generateSuggestions() {
    const userPrompt = this.promptValue.trim();
    if (!userPrompt) return;
    this.isLoading.set(true);
    this.error.set('');
    this.suggestions.set([]);

    const existingTasks = this.taskService.getTasks().slice(0,5)
      .map((t) => `- ${t.title} (${t.priority}, ${t.status})`).join('\n');

    const systemPrompt = `You are a productivity assistant. Generate exactly 4 smart task suggestions.
Existing tasks:\n${existingTasks || 'None'}
Respond ONLY with a valid JSON array, no markdown, no backticks.
Each object: id (string), title, description, priority ("low"|"medium"|"high"), category ("work"|"personal"|"finance"|"health"|"other"), estimatedTime (e.g. "30 min"), reasoning, accepted (false).`;

    try {
      // Mocking the AI API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      const mockResponse: AISuggestion[] = [
        { id: uuidv4(), title: 'Draft Release Notes', description: 'Write comprehensive release notes for the new version.', priority: 'high', category: 'work', estimatedTime: '45 min', reasoning: 'Crucial for product launch.', accepted: false },
        { id: uuidv4(), title: 'Update Marketing Assets', description: 'Create banners and social media posts for the launch.', priority: 'medium', category: 'work', estimatedTime: '2 hours', reasoning: 'Needed to generate early traction.', accepted: false },
        { id: uuidv4(), title: 'Final QA Pass', description: 'Perform a final round of functional testing before deployment.', priority: 'high', category: 'work', estimatedTime: '1.5 hours', reasoning: 'Ensures a smooth release.', accepted: false },
        { id: uuidv4(), title: 'Team Sync', description: 'Quick meeting with the team to align on launch day execution.', priority: 'medium', category: 'work', estimatedTime: '30 min', reasoning: 'Important to address any last-minute blockers.', accepted: false }
      ];
      this.suggestions.set(mockResponse.map((s) => ({ ...s, priority: toPriority(s.priority), category: toCategory(s.category), accepted: false })));
      this.hasGenerated.set(true);
    } catch {
      this.error.set('Failed to generate suggestions. Please check your connection and try again.');
    } finally {
      this.isLoading.set(false);
    }
  }

  toggleAccept(suggestion: AISuggestion) {
    this.suggestions.update((list) => list.map((s) => s.id === suggestion.id ? { ...s, accepted: !s.accepted } : s));
  }

  addAcceptedTasks() {
    const accepted = this.suggestions().filter((s) => s.accepted);
    const now = new Date();
    const defaultDue = new Date(now);
    defaultDue.setDate(defaultDue.getDate() + 7);
    accepted.forEach((s) => {
      const newTask: Task = {
        id: uuidv4(),
        title: s.title,
        description: s.description,
        priority: s.priority,
        category: s.category,
        status: 'todo',
        completed: false,
        tags: ['ai-suggested'],
        subtasks: [],
        notes: s.reasoning,
        dueDate: defaultDue,
        createdAt: now,
      };
      this.taskService.addTask(newTask);
    });
    this.suggestions.update((list) => list.filter((s) => !s.accepted));
  }

  priorityColor(priority: string): string {
    return ({high:'#ef4444',medium:'#f59e0b',low:'#22c55e'} as Record<string,string>)[priority] ?? '#64748b';
  }
}