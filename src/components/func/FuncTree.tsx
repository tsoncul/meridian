import { useState } from 'react';
import { ChevronRight, ChevronDown, Cog } from 'lucide-react';
import type { CiMeta, TreeRow } from '@/data/ui';
import { StatusBadge } from '@/components/ui/Badges';
import { CoverageDot } from '@/components/ui/Coverage';
import type { MappingRow } from '@/plm/types';
import { coverageOfLogical } from '@/plm/adapter';

interface RowCtx {
  rows: TreeRow[];
  meta: Map<number, CiMeta>;
  mappingRows?: MappingRow[];
  onOpenCi: (ciId: number) => void;
}

function FuncRows({ row, ctx, openSet, toggle }: {
  row: TreeRow;
  ctx: RowCtx;
  openSet: Set<number>;
  toggle: (id: number) => void;
}) {
  const m = ctx.meta.get(row.ciId);
  if (!m) return null;
  const open = openSet.has(row.ciId);
  const cov = coverageOfLogical(ctx.mappingRows, row.ciId);

  return (
    <>
      <tr
        onClick={() => ctx.onOpenCi(row.ciId)}
        className="border-b border-slate-100 last:border-0 cursor-pointer hover:bg-emerald-50/50 transition-colors"
      >
        <td className="pl-2 pr-2 py-1">
          <div className="flex items-center gap-1.5" style={{ paddingLeft: (row.depth - 1) * 18 }}>
            {row.hasKids ? (
              <button
                onClick={(e) => { e.stopPropagation(); toggle(row.ciId); }}
                className="p-0.5 rounded hover:bg-slate-200 text-slate-500"
              >
                {open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              </button>
            ) : (
              <span className="w-[22px]" />
            )}
            <span className="w-5 h-5 rounded bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
              <Cog size={11} className="text-emerald-700" />
            </span>
            <span className="font-mono text-2xs text-slate-500 font-medium shrink-0">{m.number}</span>
            <span className="text-[12px] text-slate-800">{m.name}</span>
          </div>
        </td>
        <td className="px-2 py-1"><StatusBadge status={m.status} /></td>
        <td className="px-2 py-1"><CoverageDot state={cov} /></td>
        <td className="px-3 py-1 font-mono text-2xs text-slate-500 truncate max-w-[220px]">
          {m.md.requirements?.[0]?.label} {m.md.requirements?.[0]?.value}
        </td>
      </tr>
      {row.hasKids &&
        open &&
        ctx.rows
          .filter((r) => r.depth === row.depth + 1 && r.parentId === row.ciId)
          .map((c) => <FuncRows key={`${c.ciId}:${c.depth}`} row={c} ctx={ctx} openSet={openSet} toggle={toggle} />)}
    </>
  );
}

export function FuncTree({ rows, meta, mappingRows, onOpenCi }: {
  rows: TreeRow[];
  meta: Map<number, CiMeta>;
  mappingRows?: MappingRow[];
  onOpenCi: (ciId: number) => void;
}) {
  const [open, setOpen] = useState<Set<number>>(new Set());
  const toggle = (id: number) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const ctx: RowCtx = { rows, meta, mappingRows, onOpenCi };
  const roots = rows.filter((r) => r.depth === 1);

  return (
    <div className="overflow-auto flex-1 min-h-0">
      <table className="w-full text-xs border-separate border-spacing-0">
        <thead className="sticky top-0 z-10">
          <tr className="bg-slate-50">
            <th className="text-left font-medium text-2xs uppercase tracking-wide text-slate-500 px-2 py-1.5 border-b border-slate-200">Logical CI</th>
            <th className="text-left font-medium text-2xs uppercase tracking-wide text-slate-500 px-2 py-1.5 border-b border-slate-200 w-24">Status</th>
            <th className="text-left font-medium text-2xs uppercase tracking-wide text-slate-500 px-2 py-1.5 border-b border-slate-200 w-10" title="Coverage">Cov</th>
            <th className="text-left font-medium text-2xs uppercase tracking-wide text-slate-500 px-3 py-1.5 border-b border-slate-200">Requirement</th>
          </tr>
        </thead>
        <tbody>
          {roots.map((r) => (
            <FuncRows key={`${r.ciId}:${r.depth}`} row={r} ctx={ctx} openSet={open} toggle={toggle} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
