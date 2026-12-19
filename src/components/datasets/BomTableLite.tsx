import { useApp } from '@/state/appStore';
import { metaMapFor } from '@/plm/adapter';
import type { PlmSnapshot } from '@/plm/connector';
import type { ResolutionContext } from '@/plm/types';
import type { TreeRow } from '@/data/ui';

/** Flat single-level BOM line table with resolved child names. */
export function BomTableLite({
  snap,
  ctx,
  rows,
  systemId,
  targetView = 'physicalCi',
}: {
  snap: PlmSnapshot;
  ctx: ResolutionContext;
  rows: TreeRow[];
  systemId: string;
  targetView?: 'physicalCi' | 'logicalCi';
}) {
  const navigate = useApp((s) => s.navigate);
  const meta = metaMapFor(snap, ctx, rows.map((r) => r.ciId));
  const nameOf = (ciId: number) => meta.get(ciId)?.name;
  return (
    <table className="w-full text-xs">
      <thead>
        <tr className="border-b border-slate-200 text-slate-500 text-2xs uppercase tracking-wide">
          <th className="text-left font-medium px-3 py-1.5">Item</th>
          <th className="text-left font-medium px-3 py-1.5 w-16">Qty</th>
          <th className="text-left font-medium px-3 py-1.5 w-20">Ref Des</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => {
          const m = meta.get(r.ciId);
          return (
            <tr
              key={`${r.ciId}-${i}`}
              onClick={() => navigate({ view: targetView, systemId, ciId: String(r.ciId), label: nameOf(r.ciId) })}
              className="border-b border-slate-100 last:border-0 cursor-pointer hover:bg-sky-50/60 transition-colors"
            >
              <td className="px-3 py-1.5">
                <span className="font-mono text-2xs text-slate-500 mr-2">{m?.number ?? r.ciId}</span>
                <span className="text-slate-800">{m?.name ?? 'Unknown item'}</span>
              </td>
              <td className="px-3 py-1.5 text-slate-600">{r.qty}</td>
              <td className="px-3 py-1.5 font-mono text-slate-500">{r.refDes ?? '—'}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
