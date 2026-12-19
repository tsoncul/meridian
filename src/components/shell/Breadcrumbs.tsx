import { ChevronRight } from 'lucide-react';
import { useApp } from '@/state/appStore';
import type { Route, ViewName } from '@/state/appStore';

const VIEW_LABELS: Record<ViewName, string> = {
  systems: 'Systems',
  system: 'System',
  physicalCi: 'Physical CI',
  logicalCi: 'Logical CI',
  coverage: 'Coverage',
  changes: 'Changes',
  changeDetail: 'Change',
  documents: 'Documents',
  functionalTree: 'Functional Architecture',
};

/** Fallback when the navigating screen did not pass the item's name. */
function routeLabel(r: Route): string {
  return r.label ?? VIEW_LABELS[r.view];
}

/**
 * Breadcrumb trail of the pages the user passed through. Any crumb (and the current
 * page) is clickable to jump back to that point; the trail after it is discarded.
 */
export function Breadcrumbs() {
  const history = useApp((s) => s.history);
  const route = useApp((s) => s.route);
  const jumpTo = useApp((s) => s.jumpTo);
  const navigate = useApp((s) => s.navigate);

  const crumbs = [...history.map((r) => ({ route: r, label: routeLabel(r) })), { route, label: routeLabel(route), current: true }];

  return (
    <nav className="h-8 shrink-0 bg-white/70 border-b border-slate-200 flex items-center gap-1 px-4 overflow-x-auto">
      {crumbs.map((c, i) => {
        const isCurrent = i === crumbs.length - 1;
        return (
          <span key={i} className="flex items-center gap-1 whitespace-nowrap">
            {i > 0 && <ChevronRight size={12} className="text-slate-300 shrink-0" />}
            <button
              onClick={() => (isCurrent ? undefined : jumpTo(i))}
              disabled={isCurrent}
              className={`text-xs transition-colors ${
                isCurrent
                  ? 'text-slate-800 font-semibold cursor-default'
                  : 'text-slate-500 hover:text-sky-700 hover:underline underline-offset-2'
              }`}
            >
              {c.label}
            </button>
          </span>
        );
      })}
      <span className="flex-1" />
      {(history.length > 1 || (history.length === 1 && history[0].view !== 'systems')) && (
        <button
          onClick={() => navigate(route, { reset: true })}
          className="text-2xs text-slate-400 hover:text-slate-600 transition-colors whitespace-nowrap"
          title="Clear breadcrumb trail"
        >
          reset
        </button>
      )}
      <span className="h-4 w-px bg-slate-200 mx-1" />
      <button
        onClick={() => useApp.getState().back()}
        disabled={history.length === 0}
        className="text-2xs font-medium text-sky-700 hover:text-sky-900 disabled:text-slate-300 disabled:hover:no-underline transition-colors whitespace-nowrap"
      >
        Back
      </button>
    </nav>
  );
}
