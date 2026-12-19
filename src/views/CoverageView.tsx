import { useState } from 'react';
import { ChevronDown, ChevronRight, Table2, Network } from 'lucide-react';
import { useApp } from '@/state/appStore';
import { usePlm } from '@/plm/usePlm';
import { loadSnapshot, loadSystems } from '@/plm/loaders';
import { bomTable, coverageOfLogical, functionalTree, mappingRows, mdAt, metaMapFor } from '@/plm/adapter';
import type { PlmSnapshot } from '@/plm/connector';
import { Panel } from '@/components/ui/Panel';
import { StatusBadge } from '@/components/ui/Badges';
import type { MappingKind, TreeRow } from '@/data/ui';
import type { MappingRow } from '@/plm/types';

const kindBg: Record<MappingKind, string> = {
  implements: 'bg-emerald-100 text-emerald-800',
  partial: 'bg-amber-100 text-amber-800',
  shared: 'bg-sky-100 text-sky-800',
};

export function CoverageView({ systemId }: { systemId?: string }) {
  const navigate = useApp((s) => s.navigate);
  const [view, setView] = useState<'matrix' | 'register'>('matrix');
  const [expanded, setExpanded] = useState<Set<number>>(new Set());

  const snap = usePlm<PlmSnapshot>(loadSnapshot, [systemId]);
  const systems = usePlm(loadSystems, []);

  if (!snap || !systems) return <div className="p-6 text-sm text-slate-400">Loading coverage…</div>;

  const ctx = { kind: 'latest' as const };
  const defaultId = systems[0]?.ci.id ?? 0;
  const activeId = systemId ? Number(systemId) : defaultId;
  const active = mdAt(snap, ctx, activeId);
  if (!active.md) return <div className="p-6 text-sm text-slate-400">System not found.</div>;

  const register = mappingRows(snap, ctx, activeId);
  const rows = register?.rows ?? [];

  const func = functionalTree(snap, ctx, activeId);
  const be = bomTable(snap, ctx, activeId, 'EBOM');
  const allIds = Array.from(new Set([...(func?.rows ?? []), ...(be?.rows ?? [])].map((r) => r.ciId)));
  const meta = metaMapFor(snap, ctx, allIds);

  const allFuncRows: TreeRow[] = func?.rows ?? [];
  const parentById = new Map<number, number | null>();
  for (const r of allFuncRows) parentById.set(r.ciId, r.parentId ?? null);

  const logicalRows: TreeRow[] = allFuncRows.filter((r) => {
    let ancestor = parentById.get(r.ciId) ?? null;
    while (ancestor !== null) {
      if (!expanded.has(ancestor)) return false;
      ancestor = parentById.get(ancestor) ?? null;
    }
    return true;
  });

  const allLogicalIds: number[] = [];
  for (const r of allFuncRows) if (!allLogicalIds.includes(r.ciId)) allLogicalIds.push(r.ciId);

  const physIds: number[] = [];
  for (const r of be?.rows ?? []) if (!physIds.includes(r.ciId)) physIds.push(r.ciId);
  const cols = physIds;

  const mappedPhys = new Set(rows.map((r) => r.physicalId));
  const activeIdStr = String(activeId);

  return (
    <div className="flex flex-col h-full min-h-0 p-3 gap-3">
      <div className="flex items-center gap-3 shrink-0">
        <select
          value={activeIdStr}
          onChange={(e) => navigate({ view: 'coverage', systemId: e.target.value, label: systems.find((s) => String(s.ci.id) === e.target.value)?.name })}
          className="text-xs bg-white border border-slate-200 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
        >
          {systems.map((s) => (
            <option key={s.ci.id} value={String(s.ci.id)}>{s.name}</option>
          ))}
        </select>
        {register && (
          <div className="flex items-center gap-1.5 text-2xs">
            <span className="font-mono text-slate-500">Mapping Register</span>
            <span className="font-mono font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded px-1.5 py-0.5">Rev {register.rev ?? '—'}</span>
            <span className="text-slate-400">· rows versioned as one block</span>
          </div>
        )}
        <div className="flex-1" />
        <div className="flex items-center rounded border border-slate-200 overflow-hidden bg-white">
          <button
            onClick={() => setView('matrix')}
            className={`flex items-center gap-1 px-2.5 py-1 text-2xs font-medium ${view === 'matrix' ? 'bg-slate-800 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            <Network size={11} /> Matrix
          </button>
          <button
            onClick={() => setView('register')}
            className={`flex items-center gap-1 px-2.5 py-1 text-2xs font-medium ${view === 'register' ? 'bg-slate-800 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            <Table2 size={11} /> Register
          </button>
        </div>
      </div>

      {view === 'matrix' ? (
        <div className="flex-1 min-h-0 grid grid-cols-[1fr_280px] gap-3">
          <Panel title={`Coverage Matrix — ${logicalRows.length} logical × ${cols.length} physical`}>
            <div className="overflow-auto flex-1 min-h-0">
              <table className="text-xs border-separate border-spacing-0">
                <thead className="sticky top-0 z-10">
                  <tr>
                    <th className="bg-slate-50 text-left font-medium text-2xs uppercase tracking-wide text-slate-500 px-2 py-1.5 border-b border-slate-200 min-w-64 sticky left-0 z-10">
                      Logical CI
                    </th>
                    {cols.map((pid) => {
                      const ci = meta.get(pid);
                      return (
                        <th key={pid} title={ci?.name} className="bg-slate-50 border-b border-slate-200 w-16 align-bottom">
                          <div className="h-24 flex items-end justify-center pb-1.5">
                            <span
                              className="font-mono text-2xs text-slate-600 whitespace-nowrap"
                              style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                            >
                              {ci?.number ?? pid}
                            </span>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {logicalRows.map((lr) => {
                    const lf = meta.get(lr.ciId);
                    if (!lf) return null;
                    return (
                      <tr key={`${lr.parentId ?? 'root'}:${lr.ciId}:${lr.depth}`}>
                        <td
                          onClick={() => navigate({ view: 'logicalCi', systemId: activeIdStr, ciId: String(lr.ciId), label: lf.name })}
                          className="px-2 py-1 border-b border-slate-100 sticky left-0 z-[5] bg-white hover:bg-sky-50 cursor-pointer transition-colors"
                        >
                          <div className="flex items-center gap-1.5" style={{ paddingLeft: (lr.depth - 1) * 16 }}>
                            {lr.hasKids ? (
                              <button
                                onClick={(e) => { e.stopPropagation(); setExpanded((s) => { const n = new Set(s); if (n.has(lr.ciId)) n.delete(lr.ciId); else n.add(lr.ciId); return n; }); }}
                                className="p-0.5 rounded hover:bg-slate-200 text-slate-500"
                              >
                                {expanded.has(lr.ciId) ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                              </button>
                            ) : (
                              <span className="w-[18px]" />
                            )}
                            <span className="font-mono text-2xs text-slate-500">{lf.number}</span>
                            <span className="text-slate-800">{lf.name}</span>
                          </div>
                        </td>
                        {cols.map((pid) => {
                          const row: MappingRow | undefined = rows.find((r) => r.functionalId === lr.ciId && r.physicalId === pid);
                          if (!row) {
                            return <td key={pid} className="border border-slate-100 w-16 text-center text-slate-200">·</td>;
                          }
                          return (
                            <td key={pid} className={`border border-slate-100 w-16 text-center text-2xs font-medium ${kindBg[row.kind]}`}>
                              {row.kind === 'implements' ? '✓' : row.kind === 'partial' ? '◐' : '◑'}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>

          <div className="flex flex-col gap-3 min-h-0">
            <Panel title="Coverage Gaps" className="min-h-0 flex-1">
              <div className="overflow-auto flex-1 min-h-0 p-2 space-y-1.5">
                {(() => {
                  const mappedLogical = new Set(rows.map((r) => r.functionalId));
                  const uncovered = allLogicalIds.filter((ciId) => !mappedLogical.has(ciId));
                  const orphans = cols.filter((pid) => !mappedPhys.has(pid));
                  return (
                    <>
                      <div className="text-2xs font-semibold uppercase tracking-wide text-amber-700 px-1">Uncovered logical ({uncovered.length})</div>
                      {uncovered.length === 0 && <p className="text-2xs text-slate-400 px-1">All logical CIs have a physical realization.</p>}
                      {uncovered.map((ciId) => {
                        const lf = meta.get(ciId);
                        return lf ? (
                          <button
                            key={ciId}
                            onClick={() => navigate({ view: 'logicalCi', systemId: activeIdStr, ciId: String(ciId), label: lf.name })}
                            className="w-full text-left flex items-center gap-1.5 px-2 py-1 rounded border border-amber-200 bg-amber-50 hover:bg-amber-100 transition-colors"
                          >
                            <span className="font-mono text-2xs text-amber-700">{lf.number}</span>
                            <span className="text-2xs text-slate-700 truncate">{lf.name}</span>
                          </button>
                        ) : null;
                      })}
                      <div className="text-2xs font-semibold uppercase tracking-wide text-slate-500 px-1 pt-2">Orphan physical ({orphans.length})</div>
                      {orphans.map((pid) => {
                        const pc = meta.get(pid);
                        return pc ? (
                          <button
                            key={pid}
                            onClick={() => navigate({ view: 'physicalCi', systemId: activeIdStr, ciId: String(pid), label: pc.name })}
                            className="w-full text-left flex items-center gap-1.5 px-2 py-1 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors"
                          >
                            <span className="font-mono text-2xs text-slate-600">{pc.number}</span>
                            <span className="text-2xs text-slate-700 truncate">{pc.name}</span>
                          </button>
                        ) : null;
                      })}
                    </>
                  );
                })()}
              </div>
            </Panel>
            <Panel title="Legend" className="shrink-0">
              <p className="text-2xs text-slate-500 p-2.5 leading-relaxed">
                Rows: logical CIs. Columns: physical CIs.
                <br />✓ implemented · ◐ partial · ◑ shared
                <br />The mapping register is a versioned dataset — rows change as one block per revision.
              </p>
            </Panel>
          </div>
        </div>
      ) : (
        <Panel title={`Mapping Register — ${rows.length} entries`} className="flex-1 min-h-0">
          <div className="overflow-auto flex-1 min-h-0">
            <table className="w-full text-xs">
              <thead className="sticky top-0">
                <tr className="bg-slate-50 border-b border-slate-200 text-2xs uppercase tracking-wide text-slate-500">
                  <th className="text-left font-medium px-3 py-1.5">Logical CI</th>
                  <th className="text-left font-medium px-3 py-1.5 w-28">Relation</th>
                  <th className="text-left font-medium px-3 py-1.5">Physical CI</th>
                  <th className="text-left font-medium px-3 py-1.5">Note</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const lf = meta.get(r.functionalId);
                  const pc = meta.get(r.physicalId);
                  return (
                    <tr key={i} className="border-b border-slate-100 last:border-0 hover:bg-sky-50/70 transition-colors">
                      <td className="px-3 py-1 cursor-pointer" onClick={() => navigate({ view: 'logicalCi', systemId: activeIdStr, ciId: String(r.functionalId), label: lf?.name })}>
                        <span className="font-mono text-2xs text-slate-500 mr-2">{lf?.number ?? r.functionalId}</span>
                        <span className="text-slate-700">{lf?.name}</span>
                      </td>
                      <td className="px-3 py-1 font-mono text-2xs text-slate-600">&laquo;{r.kind}&raquo;</td>
                      <td className="px-3 py-1 cursor-pointer" onClick={() => navigate({ view: 'physicalCi', systemId: activeIdStr, ciId: String(r.physicalId), label: pc?.name })}>
                        <span className="font-mono text-slate-800 font-medium mr-2">{pc?.number ?? r.physicalId}</span>
                        <span className="text-slate-700">{pc?.name}</span>
                      </td>
                      <td className="px-3 py-1 text-2xs text-slate-500">{r.note ?? '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </div>
  );
}
