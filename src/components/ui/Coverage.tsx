import { Network, AlertTriangle } from 'lucide-react';
import type { Coverage } from '@/data/ui';

const coverageStyles: Record<Coverage, { dot: string; title: string; cell: string }> = {
  covered: { dot: 'bg-emerald-500', title: 'Fully covered', cell: 'bg-emerald-100 text-emerald-800' },
  partial: { dot: 'bg-amber-400', title: 'Partially covered', cell: 'bg-amber-100 text-amber-800' },
  none: { dot: 'bg-slate-200', title: 'No counterpart', cell: 'bg-slate-100 text-slate-300' },
};

const kindGlyph: Record<string, string> = { implements: '●', partial: '◐', shared: '◑' };

export function CoverageDot({ state }: { state: Coverage }) {
  const s = coverageStyles[state];
  return (
    <span
      title={s.title}
      className={`inline-block w-2 h-2 rounded-full ${s.dot} ${state === 'none' ? 'ring-1 ring-slate-300' : ''}`}
    />
  );
}

export function CoverageCell({ state }: { state: Coverage | 'row' | 'col' }) {
  if (state === 'row' || state === 'col') {
    return <td className="px-2 py-1 border border-slate-200 bg-slate-50 text-slate-600" />;
  }
  const s = coverageStyles[state];
  if (state === 'none') {
    return <td className="px-2 py-1 border border-slate-100 text-center text-slate-200">·</td>;
  }
  return (
    <td className={`px-2 py-1 border border-slate-100 text-center text-2xs font-medium ${s.cell}`}>
      <AlertTriangle size={10} className={`inline mr-0.5 ${state === 'partial' ? '' : 'hidden'}`} />
      {state === 'partial' ? kindGlyph.partial : '✓'}
    </td>
  );
}

export function MappingKindBadge({ kind }: { kind: string }) {
  const cls: Record<string, string> = {
    implements: 'bg-emerald-50 text-emerald-700 border-emerald-300',
    partial: 'bg-amber-50 text-amber-700 border-amber-300',
    shared: 'bg-sky-50 text-sky-700 border-sky-300',
  };
  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-2xs font-medium ${cls[kind]}`}>
      <Network size={9} /> {kind}
    </span>
  );
}
