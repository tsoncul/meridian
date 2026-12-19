import { Boxes, GitPullRequest, FileStack, Bell, Search, Layers3, Workflow, Network, RefreshCw } from 'lucide-react';
import { useApp } from '@/state/appStore';
import type { ViewName } from '@/state/appStore';
import { usePlm } from '@/plm/usePlm';
import { loadSystems, loadCns } from '@/plm/loaders';
import { mdAt } from '@/plm/adapter';

const X1 = 90001;

interface NavItem {
  label: string;
  icon: typeof Layers3;
  view: ViewName;
  isActive: (route: { view: ViewName; bomKind?: string }) => boolean;
  badge?: boolean;
}

const NAV: { section: string; items: NavItem[] }[] = [
  {
    section: 'Engineering',
    items: [
      {
        label: 'Product Tree',
        icon: Layers3,
        view: 'system',
        isActive: (r) => r.view === 'system' || r.view === 'physicalCi',
      },
      {
        label: 'Functional Architecture',
        icon: Workflow,
        view: 'functionalTree',
        isActive: (r) => r.view === 'functionalTree' || r.view === 'logicalCi',
      },
      {
        label: 'Coverage',
        icon: Network,
        view: 'coverage',
        isActive: (r) => r.view === 'coverage',
      },
    ],
  },
  {
    section: 'Process',
    items: [
      {
        label: 'Changes',
        icon: GitPullRequest,
        view: 'changes',
        isActive: (r) => r.view === 'changes' || r.view === 'changeDetail',
        badge: true,
      },
      {
        label: 'Documents',
        icon: FileStack,
        view: 'documents',
        isActive: (r) => r.view === 'documents',
      },
    ],
  },
];

export function Sidebar() {
  const route = useApp((s) => s.route);
  const navigate = useApp((s) => s.navigate);
  const changeBoardCount = usePlm(loadCns, [])?.filter((c) => c.status === 'In Review').length ?? 0;
  const systemId = Number(route.systemId ?? X1);
  const system = usePlm(loadSystems, []);

  const current = system?.find((s) => s.ci.id === systemId) ?? system?.find((s) => s.ci.id === X1) ?? null;

  return (
    <aside className="w-60 shrink-0 bg-slate-900 text-slate-300 flex flex-col">
      <button
        onClick={() => navigate({ view: 'systems', label: 'Systems' }, { reset: true })}
        className="h-12 flex items-center gap-2.5 px-4 border-b border-slate-700/60 text-left hover:bg-slate-800/60 transition-colors shrink-0"
      >
        <div className="w-7 h-7 rounded bg-gradient-to-br from-sky-400 to-sky-600 flex items-center justify-center">
          <Boxes size={16} className="text-white" />
        </div>
        <div className="leading-tight">
          <div className="text-[13px] font-semibold text-white tracking-wide">Meridian</div>
          <div className="text-2xs text-slate-500 font-mono">PLM · CM2</div>
        </div>
      </button>

      <button
        onClick={() => navigate(current ? { view: 'system', systemId: String(current.ci.id), bomKind: 'EBOM', label: current.name } : { view: 'systems', label: 'Systems' }, { reset: true })}
        className="mx-3 mt-3 rounded-lg border border-slate-700/70 bg-slate-800/70 px-3 py-2.5 text-left hover:border-sky-500/60 hover:bg-slate-800 transition-colors group shrink-0"
        title="Current system context"
      >
        <div className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-widest text-slate-500 group-hover:text-slate-400">
          System Context
          <RefreshCw size={10} className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
        {current ? (
          <>
            <div className="mt-1.5 text-[13px] font-semibold text-white leading-snug">{current.name}</div>
            <div className="mt-1 flex items-center gap-1.5">
              <span className="font-mono text-2xs text-sky-300">{current.number}</span>
            </div>
          </>
        ) : (
          <div className="mt-1.5 text-[13px] text-slate-400 italic">No system selected</div>
        )}
      </button>

      <nav className="flex-1 py-3 overflow-y-auto">
        {NAV.map((sec) => (
          <div key={sec.section} className="mb-4">
            <div className="px-4 pb-1.5 text-2xs font-semibold uppercase tracking-widest text-slate-500">
              {sec.section}
            </div>
            <ul>
              {sec.items.map((item) => {
                const active = item.isActive(route);
                return (
                  <li key={item.label}>
                    <button
                      onClick={() =>
                        item.view === 'system'
                          ? navigate({ view: 'system', systemId: String(current?.ci.id ?? X1), bomKind: 'EBOM', label: current?.name }, { reset: true })
                          : item.view === 'functionalTree'
                            ? navigate({ view: 'functionalTree', systemId: String(current?.ci.id ?? X1), label: current?.name }, { reset: true })
                            : item.view === 'coverage'
                              ? navigate({ view: 'coverage', systemId: String(current?.ci.id ?? X1), label: current?.name }, { reset: true })
                              : navigate({ view: item.view, label: item.label }, { reset: true })
                      }
                      className={`w-full flex items-center gap-2.5 px-4 py-1.5 text-[13px] transition-colors ${
                        active
                          ? 'bg-slate-800 text-white font-medium border-l-2 border-sky-400 pl-[14px]'
                          : 'border-l-2 border-transparent hover:bg-slate-800/60 hover:text-white pl-[14px]'
                      }`}
                    >
                      <item.icon size={15} strokeWidth={1.8} className="shrink-0" />
                      <span className="truncate">{item.label}</span>
                      {item.badge && changeBoardCount > 0 && (
                        <span className="ml-auto inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-amber-500 text-slate-900 text-[10px] font-bold">
                          {changeBoardCount}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-700/60 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-slate-700 flex items-center justify-center text-[10px] font-semibold text-slate-200">
            LN
          </div>
          <div className="leading-tight min-w-0">
            <div className="text-xs text-slate-200 font-medium truncate">L. Novak</div>
            <div className="text-2xs text-slate-500">Systems Engineering</div>
          </div>
        </div>
      </div>
    </aside>
  );
}

export function TopBar() {
  const navigate = useApp((s) => s.navigate);
  const changeBoardCount = usePlm(loadCns, [])?.filter((c) => c.status === 'In Review').length ?? 0;

  return (
    <header className="h-12 shrink-0 bg-white border-b border-slate-200 flex items-center gap-3 px-4">
      <div className="relative w-72">
        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          placeholder="Search CIs, changes, documents…"
          className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-100 border border-transparent rounded-md focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500 focus:border-sky-500 transition-colors"
        />
      </div>
      <div className="flex-1" />
      <button
        onClick={() => navigate({ view: 'changes', label: 'Changes' }, { reset: true })}
        className="relative p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition-colors"
        title="Pending approvals"
      >
        <Bell size={16} strokeWidth={1.8} />
        {changeBoardCount > 0 && (
          <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white" />
        )}
      </button>
      <div className="h-5 w-px bg-slate-200" />
      <div className="flex items-center gap-2 text-xs text-slate-600">
        <span className="font-mono">CM2 Base</span>
      </div>
    </header>
  );
}
