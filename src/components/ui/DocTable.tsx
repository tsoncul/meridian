import type { DocRef } from '@/data/ui';
import { DocIcon, DocLabel } from './DocIcon';
import { StatusBadge } from './Badges';

export function DocTable({ items, onOpen }: { items: DocRef[]; onOpen?: (doc: DocRef) => void }) {
  if (items.length === 0) {
    return <p className="text-xs text-slate-400 italic p-3">No documents attached.</p>;
  }
  return (
    <table className="w-full text-xs">
      <thead>
        <tr className="border-b border-slate-200 text-slate-500 text-2xs uppercase tracking-wide">
          <th className="text-left font-medium px-3 py-1.5">Document</th>
          <th className="text-left font-medium px-3 py-1.5 w-14">Type</th>
          <th className="text-left font-medium px-3 py-1.5 w-16">Rev</th>
          <th className="text-left font-medium px-3 py-1.5 w-24">Status</th>
          <th className="text-right font-medium px-3 py-1.5 w-16">Size</th>
          <th className="text-right font-medium px-3 py-1.5 w-24">Updated</th>
        </tr>
      </thead>
      <tbody>
        {items.map((d) => (
          <tr
            key={d.id}
            onClick={() => onOpen?.(d)}
            className={`border-b border-slate-100 last:border-0 ${onOpen ? 'cursor-pointer hover:bg-sky-50/60' : ''} transition-colors`}
          >
            <td className="px-3 py-1.5">
              <span className="flex items-center gap-2 min-w-0">
                <DocIcon kind={d.kind} />
                <span className="truncate text-slate-700">{d.name}</span>
              </span>
            </td>
            <td className="px-3 py-1.5"><DocLabel kind={d.kind} /></td>
            <td className="px-3 py-1.5 font-mono text-slate-600">{d.rev}</td>
            <td className="px-3 py-1.5"><StatusBadge status={d.status} /></td>
            <td className="px-3 py-1.5 text-right text-slate-500">{d.size}</td>
            <td className="px-3 py-1.5 text-right text-slate-500">{d.updated}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
