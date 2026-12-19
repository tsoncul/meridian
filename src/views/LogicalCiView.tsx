import { Package } from 'lucide-react';
import { useApp } from '@/state/appStore';
import { usePlm } from '@/plm/usePlm';
import { loadSnapshot } from '@/plm/loaders';
import { docsFor, mappingRows, mdAt, metaMapFor } from '@/plm/adapter';
import type { PlmSnapshot } from '@/plm/connector';
import { Panel } from '@/components/ui/Panel';
import { StatusBadge, RevChip } from '@/components/ui/Badges';
import { DocTable } from '@/components/ui/DocTable';
import { MappingKindBadge } from '@/components/ui/Coverage';

export function LogicalCiView({ systemId, ciId }: { systemId: string; ciId: string }) {
  const id = Number(ciId);
  const navigate = useApp((s) => s.navigate);

  const snap = usePlm<PlmSnapshot>(loadSnapshot, [systemId, ciId]);
  if (!snap) return <div className="p-6 text-sm text-slate-400">Loading function…</div>;

  const ctx = { kind: 'latest' as const };
  const f = mdAt(snap, ctx, id);
  if (!f.md) return <div className="p-6 text-sm text-slate-400">CI not found.</div>;

  const register = mappingRows(snap, ctx, Number(systemId));
  const sysName = mdAt(snap, ctx, Number(systemId)).md?.name;
  const rows = (register?.rows ?? []).filter((r) => r.functionalId === id);
  const realizedMeta = metaMapFor(snap, ctx, rows.map((r) => r.physicalId));

  return (
    <div className="flex flex-col h-full min-h-0 p-3 gap-3">
      <div className="bg-white border border-slate-200 rounded-lg shadow-panel px-4 py-3 flex items-center gap-4 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-2xs text-slate-500 font-medium bg-emerald-50 border border-emerald-200 rounded px-1.5 py-0.5">{f.md.number}</span>
            <h1 className="text-base font-semibold text-slate-800">{f.md.name}</h1>
            <StatusBadge status={f.md.status} />
          </div>
          <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
            <span>Logical CI</span>
            <RevChip rev={f.rev ?? '—'} />
            <span>·</span>
            <button onClick={() => navigate({ view: 'system', systemId, bomKind: 'EBOM', label: sysName })} className="text-sky-700 hover:underline underline-offset-2 font-medium">
              System {Number(systemId)}
            </button>
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-600 bg-white border border-slate-200 rounded-lg shadow-panel px-4 py-2.5 shrink-0 max-w-3xl">
        {f.md.description}
      </p>

      <div className="flex-1 min-h-0 grid grid-cols-3 gap-3">
        <Panel title="Requirements" className="min-h-0">
          <dl className="p-3 space-y-2.5 overflow-auto flex-1 min-h-0">
            {(f.md.requirements ?? []).map((r) => (
              <div key={r.label} className="border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                <dt className="text-2xs uppercase tracking-wide text-slate-400 font-semibold">{r.label}</dt>
                <dd className="text-xs text-slate-800 font-mono font-medium mt-0.5">{r.value}</dd>
              </div>
            ))}
          </dl>
        </Panel>

        <Panel title="Realized By (Physical CIs)" className="min-h-0">
          <div className="overflow-auto flex-1 min-h-0">
            {rows.length === 0 ? (
              <p className="text-xs text-slate-400 italic p-3">No physical realization mapped — coverage gap.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {rows.map((r, i) => {
                  const pc = realizedMeta.get(r.physicalId);
                  return (
                    <li key={i}>
                      <button
                        onClick={() => navigate({ view: 'physicalCi', systemId, ciId: String(r.physicalId), label: pc?.name })}
                        className="w-full text-left px-3 py-2 hover:bg-sky-50/70 transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <Package size={12} className="text-slate-400 shrink-0" />
                          <span className="font-mono text-xs text-slate-800 font-medium">{pc?.number ?? r.physicalId}</span>
                          <span className="text-xs text-slate-700 truncate">{pc?.name}</span>
                          <span className="ml-auto shrink-0"><MappingKindBadge kind={r.kind} /></span>
                        </div>
                        {r.note && <p className="text-2xs text-slate-500 mt-1">{r.note}</p>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Panel>

        <Panel title="Documents" className="min-h-0">
          <div className="overflow-auto flex-1 min-h-0">
            <DocTable items={docsFor(snap, ctx, id)} />
          </div>
        </Panel>
      </div>
    </div>
  );
}
