import { useState, useMemo } from 'react';
import { Search, ArrowUpDown, ChevronUp, ChevronDown } from 'lucide-react';
import { useApp } from '@/state/appStore';
import type { Route } from '@/state/appStore';

export interface Column<T> {
  key: string;
  header: string;
  width?: string;
  align?: 'left' | 'right';
  render: (row: T) => React.ReactNode;
  sortValue?: (row: T) => string | number;
}

export function DataTable<T>({ rows, columns, rowRoute, rowKey, dense = false, initialSort }: {
  rows: T[];
  columns: Column<T>[];
  rowRoute?: (row: T) => Route;
  rowKey: (row: T) => string;
  dense?: boolean;
  initialSort?: { key: string; dir: 'asc' | 'desc' };
}) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(initialSort ?? null);
  const navigate = useApp((s) => s.navigate);

  const filtered = useMemo(() => {
    let out = rows;
    if (query.trim()) {
      const q = query.toLowerCase();
      out = out.filter((r) =>
        columns.some((c) => {
          const v = c.sortValue ? String(c.sortValue(r)) : '';
          return v.toLowerCase().includes(q);
        }),
      );
    }
    if (sort) {
      const col = columns.find((c) => c.key === sort.key);
      if (col?.sortValue) {
        out = [...out].sort((a, b) => {
          const av = col.sortValue!(a);
          const bv = col.sortValue!(b);
          const cmp = typeof av === 'number' && typeof bv === 'number'
            ? av - bv
            : String(av).localeCompare(String(bv));
          return sort.dir === 'asc' ? cmp : -cmp;
        });
      }
    }
    return out;
  }, [rows, columns, query, sort]);

  const py = dense ? 'py-1' : 'py-1.5';

  return (
    <div className="flex flex-col min-h-0 flex-1">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-200 bg-slate-50/60 rounded-t-lg shrink-0">
        <div className="relative flex-1 max-w-xs">
          <Search size={13} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter…"
            className="w-full pl-7 pr-2 py-1 text-xs bg-white border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-sky-500 focus:border-sky-500"
          />
        </div>
        <span className="text-2xs text-slate-400 font-mono">{filtered.length} rows</span>
        <ArrowUpDown size={12} className="text-slate-300 ml-auto" />
      </div>
      <div className="overflow-auto flex-1 min-h-0">
        <table className="w-full text-xs border-separate border-spacing-0">
          <thead className="sticky top-0 z-10">
            <tr className="bg-slate-50 border-b border-slate-200">
              {columns.map((c) => {
                const active = sort?.key === c.key;
                return (
                  <th
                    key={c.key}
                    style={c.width ? { width: c.width } : undefined}
                    onClick={() => {
                      if (!c.sortValue) return;
                      setSort((s) => (!s || s.key !== c.key ? { key: c.key, dir: 'asc' } : s.dir === 'asc' ? { key: c.key, dir: 'desc' } : null));
                    }}
                    className={`text-${c.align ?? 'left'} font-medium text-2xs uppercase tracking-wide text-slate-500 px-3 ${py} border-b border-slate-200 ${c.sortValue ? 'cursor-pointer select-none hover:text-slate-700' : ''}`}
                  >
                    <span className="inline-flex items-center gap-1">
                      {c.header}
                      {active && (sort!.dir === 'asc' ? <ChevronUp size={11} /> : <ChevronDown size={11} />)}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr
                key={rowKey(r)}
                onClick={() => rowRoute && navigate(rowRoute(r))}
                className={`border-b border-slate-100 last:border-0 ${rowRoute ? 'cursor-pointer hover:bg-sky-50/70' : ''} transition-colors`}
              >
                {columns.map((c) => (
                  <td key={c.key} className={`px-3 py-1 text-${c.align ?? 'left'} text-slate-700`}>
                    {c.render(r)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <p className="text-xs text-slate-400 italic p-4 text-center">No rows match the current filter.</p>
        )}
      </div>
    </div>
  );
}
