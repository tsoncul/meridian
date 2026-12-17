import { create } from 'zustand';
import type { BomKind } from '@/data/ui';

export type ViewName = 'systems' | 'system' | 'physicalCi' | 'logicalCi' | 'coverage' | 'changes' | 'changeDetail' | 'documents' | 'functionalTree';

export interface Route {
  view: ViewName;
  systemId?: string;
  bomKind?: BomKind;
  ciId?: string;
  changeId?: string;
  /** Display name for the breadcrumb trail (the item's name, not the page type). */
  label?: string;
}

function routesEqual(a: Route, b: Route): boolean {
  return a.view === b.view && a.systemId === b.systemId && a.bomKind === b.bomKind && a.ciId === b.ciId && a.changeId === b.changeId;
}

interface AppState {
  route: Route;
  /** Where the user came from, oldest first; the current route is not in it. */
  history: Route[];
  changeBoardCount: number;
  /** opts.reset starts a fresh trail rooted at Systems (used by the left pane). */
  navigate: (r: Route, opts?: { reset?: boolean }) => void;
  /** Go to a history entry; the trail after it is dropped. */
  jumpTo: (index: number) => void;
  back: () => void;
}

export const useApp = create<AppState>((set) => ({
  route: { view: 'systems' },
  history: [],
  changeBoardCount: 2,
  navigate: (r, opts) =>
    set((s) => {
      if (opts?.reset) {
        return r.view === 'systems'
          ? { route: r, history: [] }
          : { route: r, history: [{ view: 'systems', label: 'Systems' }] };
      }
      if (routesEqual(s.route, r)) return { route: r };
      return { route: r, history: [...s.history, s.route] };
    }),
  jumpTo: (index) =>
    set((s) => {
      const target = s.history[index];
      if (!target) return {};
      return { route: target, history: s.history.slice(0, index) };
    }),
  back: () =>
    set((s) => {
      if (s.history.length === 0) return {};
      const prev = s.history[s.history.length - 1];
      return { route: prev, history: s.history.slice(0, -1) };
    }),
}));
