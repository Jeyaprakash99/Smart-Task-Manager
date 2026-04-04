// app.routes.ts — add these routes to your existing routes array

import { Routes } from '@angular/router';

export const routes: Routes = [
  // ... your existing routes ...

  {
    path: 'ai-suggestions',
    loadComponent: () =>
      import('./features/ai-suggestions/ai-suggestions.component').then(
        (m) => m.AiSuggestionsComponent
      ),
  },
  {
    path: 'analytics',
    loadComponent: () =>
      import('./features/analytics/analytics.component').then(
        (m) => m.AnalyticsComponent
      ),
  },

  // Keep your existing wildcard redirect last:
  // { path: '**', redirectTo: 'dashboard' }
];