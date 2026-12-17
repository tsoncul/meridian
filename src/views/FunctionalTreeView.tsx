import { useApp } from '@/state/appStore';
import { usePlm } from '@/plm/usePlm';
import { loadSnapshot } from '@/plm/loaders';
import { functionalTree, mappingRows, mdAt, metaMapFor } from '@/plm/adapter';
import type { PlmSnapshot } from '@/plm/connector';
import { Panel } from '@/components/ui/Panel';
import { StatusBadge, RevChip } from '@/components/ui/Badges';
import { FuncTree } from '@/components/func/FuncTree';

export function FunctionalTreeView({ systemId }: { systemId: string }) {
  const ciId = Number(systemId);
  const navigate = useApp((s) => s.navigate);

  const snap = usePlm<PlmSnapshot>(loadSnapshot, [systemId]);
  if (!snap) return <div className="p-6 text-sm text-slate-400">Loading functional architecture…</div>;

  const ctx = { kind: 'latest' as const };
  const sys = mdAt(snap, ctx, ciId);
  if (!sys.md) return <div className="p-6 text-sm text-slate-400">System not found.</div>;
  const register = mappingRows(snap, ctx, ciId);
  const func = functionalTree(snap, ctx, ciId);
  const meta = metaMapFor(snap, ctx, Array.from(new Set((func?.rows ?? []).map((r) => r.ciId))));
  const topFuncCount = func?.rows.filter((r) => r.depth === 1).length ?? 0;

  return (
    <div className="flex flex-col h-full min-h-0 p-3 gap-3">
      <div className="bg-white border border-slate-200 rounded-lg shadow-panel px-4 py-3 flex items-center gap-4 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h1 className="text-base font-semibold text-slate-800">Functional Architecture</h1>
            <StatusBadge status={sys.md.status} />
          </div>
          <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
            <span className="font-mono font-medium text-slate-600">{sys.md.number}</span>
            <span>·</span>
            <span>{sys.md.name}</span>
            <span>·</span>
            <span>{topFuncCount} top-level functions</span>
            <span>·</span>
            <RevChip rev={func?.rev ?? sys.rev ?? '—'} />
            {register && (
              <>
                <span>·</span>
                <span className="font-mono text-2xs">Mapping Register Rev {register.rev ?? '—'}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <Panel title="Functional BOM — Logical CI Breakdown" className="flex-1 min-h-0">
        {func ? (
          <FuncTree
            rows={func.rows}
            meta={meta}
            mappingRows={register?.rows}
            onOpenCi={(id) => navigate({ view: 'logicalCi', systemId, ciId: String(id), label: meta.get(id)?.name })}
          />
        ) : (
          <p className="text-xs text-slate-400 italic p-4 text-center">No functional architecture captured.</p>
        )}
      </Panel>
    </div>
  );
}
