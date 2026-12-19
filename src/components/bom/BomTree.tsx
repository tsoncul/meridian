import { useState } from 'react';
import { ChevronRight, ChevronDown, Package, Wrench, Truck, Layers, Boxes } from 'lucide-react';
import type { BomKind, CiMeta } from '@/data/ui';
import { StatusBadge, RevChip } from '@/components/ui/Badges';
import { CoverageDot } from '@/components/ui/Coverage';
import type { MappingRow } from '@/plm/types';
import { coverageOfPhysical } from '@/plm/adapter';
import type { TreeRow } from '@/data/ui';

const catIcon = (cat: string) =>
  cat === 'Assembly' ? Layers : cat === 'Purchased' ? Truck : cat === 'Consumable' ? Wrench : Package;

const bomColumns: Record<BomKind, string[]> = {
  EBOM: ['Ref Des'],
  MBOM: ['Operation'],
  SBOM: ['Service Kit', 'Unit Cost', 'Lead Time'],
};

interface RowCtx {
  kind: BomKind;
  meta: Map<number, CiMeta>;
  mappingRows?: MappingRow[];
  propsByCi?: Map<number, Record<string, string> | null>;
  pendingCiIds: Set<number>;
  rows: TreeRow[];
  onOpenCi: (ciId: number) => void;
}

function Row({ row, ctx, path, openSet, toggle }: {
  row: TreeRow;
  ctx: RowCtx;
  path: string;
  openSet: Set<string>;
  toggle: (path: string) => void;
}) {
  const m = ctx.meta.get(row.ciId);
  if (!m) return null;
  const open = openSet.has(path);
  const changed = ctx.pendingCiIds.has(row.ciId);
  const isSystem = m.md.category === 'System';
  const Icon = isSystem ? Boxes : catIcon(m.md.category);

  const props = ctx.propsByCi?.get(row.ciId);
  const unitCost = props?.unitCost ?? '—';
  const leadTime = props?.leadTime ?? '—';

  return (
    <>
      <tr
        onClick={() => ctx.onOpenCi(row.ciId)}
        className={`border-b border-slate-100 last:border-0 cursor-pointer hover:bg-sky-50/70 transition-colors ${changed ? 'bg-amber-50/40' : ''}`}
      >
        <td className="pl-2 pr-2 py-1">
          <div className="flex items-center gap-1.5" style={{ paddingLeft: (row.depth - 1) * 18 }}>
            {row.hasKids ? (
              <button
                onClick={(e) => { e.stopPropagation(); toggle(path); }}
                className="p-0.5 rounded hover:bg-slate-200 text-slate-500"
              >
                {open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              </button>
            ) : (
              <span className="w-[22px]" />
            )}
            <span className={`w-5 h-5 rounded flex items-center justify-center shrink-0 border ${isSystem ? 'bg-sky-100 border-sky-300' : 'bg-slate-100 border-slate-200'}`}>
              <Icon size={11} className={isSystem ? 'text-sky-700' : 'text-slate-500'} />
            </span>
            <span className={`font-mono text-[12px] font-medium ${isSystem ? 'text-sky-800' : 'text-slate-800'}`}>{m.number}</span>
            {changed && <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" title="Pending change" />}
          </div>
        </td>
        <td className="px-2 py-1 text-slate-700">{m.name}</td>
        <td className="px-2 py-1"><StatusBadge status={m.status} /></td>
        <td className="px-2 py-1"><RevChip rev={m.rev} /></td>
        <td className="px-2 py-1"><CoverageDot state={coverageOfPhysical(ctx.mappingRows, row.ciId)} /></td>
        {ctx.kind === 'EBOM' && (
          <>
            <td className="px-2 py-1 text-right font-mono text-slate-700">{row.qty}</td>
            <td className="px-2 py-1 font-mono text-2xs text-slate-500">{row.refDes ?? '—'}</td>
          </>
        )}
        {ctx.kind === 'MBOM' && (
          <>
            <td className="px-2 py-1 text-right font-mono text-slate-700">{row.qty}</td>
            <td className="px-2 py-1 font-mono text-2xs text-slate-500">{row.refDes ?? '—'}</td>
          </>
        )}
        {ctx.kind === 'SBOM' && (
          <>
            <td className="px-2 py-1 text-right font-mono text-slate-700">{row.qty}</td>
            <td className="px-2 py-1 font-mono text-2xs text-slate-500">{row.refDes ?? '—'}</td>
            <td className="px-2 py-1 font-mono text-slate-700">{unitCost}</td>
            <td className="px-2 py-1 text-slate-600">{leadTime}</td>
          </>
        )}
      </tr>
      {row.hasKids && open &&
        ctx.rows
          .filter((r) => r.depth === row.depth + 1 && r.parentId === row.ciId)
          .map((c, i) => {
            const childPath = `${path}/${c.ciId}:${c.refDes ?? i}`;
            return <Row key={childPath} row={c} ctx={ctx} path={childPath} openSet={openSet} toggle={toggle} />;
          })}
    </>
  );
}

export function BomTree({ rows, meta, kind, mappingRows, propsByCi, pendingCiIds, onOpenCi }: {
  rows: TreeRow[];
  meta: Map<number, CiMeta>;
  kind: BomKind;
  mappingRows?: MappingRow[];
  propsByCi?: Map<number, Record<string, string> | null>;
  pendingCiIds: Set<number>;
  onOpenCi: (ciId: number) => void;
}) {
  const [open, setOpen] = useState<Set<string>>(new Set());
  const toggle = (path: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(path)) n.delete(path);
      else n.add(path);
      return n;
    });

  const extraCols = bomColumns[kind];
  const ctx: RowCtx = { kind, meta, mappingRows, propsByCi, pendingCiIds, rows, onOpenCi };

  const roots = rows.filter((r) => r.depth === 1);

  return (
    <div className="overflow-auto flex-1 min-h-0">
      <table className="w-full text-xs border-separate border-spacing-0">
        <thead className="sticky top-0 z-10">
          <tr className="bg-slate-50">
            <th className="text-left font-medium text-2xs uppercase tracking-wide text-slate-500 px-2 py-1.5 border-b border-slate-200">CI</th>
            <th className="text-left font-medium text-2xs uppercase tracking-wide text-slate-500 px-2 py-1.5 border-b border-slate-200 w-56">Name</th>
            <th className="text-left font-medium text-2xs uppercase tracking-wide text-slate-500 px-2 py-1.5 border-b border-slate-200 w-24">Status</th>
            <th className="text-left font-medium text-2xs uppercase tracking-wide text-slate-500 px-2 py-1.5 border-b border-slate-200 w-20">Rev</th>
            <th className="text-left font-medium text-2xs uppercase tracking-wide text-slate-500 px-2 py-1.5 border-b border-slate-200 w-10" title="Coverage">Cov</th>
            <th className="text-right font-medium text-2xs uppercase tracking-wide text-slate-500 px-2 py-1.5 border-b border-slate-200 w-12">Qty</th>
            {extraCols.map((c) => (
              <th
                key={c}
                className={`font-medium text-2xs uppercase tracking-wide text-slate-500 px-2 py-1.5 border-b border-slate-200 ${
                  c === 'Unit Cost' ? 'text-right' : 'text-left'
                } ${c === 'Service Kit' || c === 'Ref Des' || c === 'Operation' || c === 'Lead Time' ? 'w-24' : 'w-20'}`}
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {roots.map((r) => (
            <Row
              key={`${r.ciId}:${r.refDes ?? 'root'}`}
              row={r}
              ctx={ctx}
              path={`${r.ciId}:${r.refDes ?? 'root'}`}
              openSet={open}
              toggle={toggle}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
