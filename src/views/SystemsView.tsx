import { Package, Network, AlertTriangle, FileStack } from 'lucide-react';
import { usePlm } from '@/plm/usePlm';
import { loadSystems, loadSnapshot } from '@/plm/loaders';
import { coverageStats } from '@/plm/adapter';
import { cnIsClosed } from '@/plm/resolver';
import type { PlmSnapshot } from '@/plm/connector';
import { Panel } from '@/components/ui/Panel';
import { DataTable } from '@/components/ui/DataTable';
import type { Column } from '@/components/ui/DataTable';
import { StatusBadge, RevChip } from '@/components/ui/Badges';

type Row = {
  id: number;
  number: string;
  name: string;
  category: string;
  rev: string;
  status: string;
  phys: number;
  log: number;
  gaps: number;
};

const columns: Column<Row>[] = [
  {
    key: 'number',
    header: 'CI Number',
    width: '110px',
    render: (r) => <span className="font-mono text-slate-800 font-medium">{r.number}</span>,
    sortValue: (r) => r.number,
  },
  {
    key: 'name',
    header: 'Name',
    render: (r) => <span className="text-slate-800 font-medium">{r.name}</span>,
    sortValue: (r) => r.name,
  },
  {
    key: 'category',
    header: 'Category',
    width: '170px',
    render: (r) => <span className="text-slate-600">{r.category}</span>,
    sortValue: (r) => r.category,
  },
  {
    key: 'rev',
    header: 'Rev',
    width: '80px',
    render: (r) => <RevChip rev={r.rev} />,
    sortValue: (r) => r.rev,
  },
  {
    key: 'status',
    header: 'Lifecycle',
    width: '105px',
    render: (r) => <StatusBadge status={r.status as never} />,
    sortValue: (r) => r.status,
  },
  {
    key: 'phys',
    header: 'Phys CIs',
    width: '80px',
    align: 'right',
    render: (r) => <span className="font-mono text-slate-700">{r.phys || '—'}</span>,
    sortValue: (r) => r.phys,
  },
  {
    key: 'log',
    header: 'Log CIs',
    width: '80px',
    align: 'right',
    render: (r) => <span className="font-mono text-slate-700">{r.log || '—'}</span>,
    sortValue: (r) => r.log,
  },
  {
    key: 'gaps',
    header: 'Coverage Gaps',
    width: '120px',
    align: 'right',
    render: (r) =>
      r.gaps > 0 ? (
        <span className="inline-flex items-center justify-center min-w-5 h-4 px-1 rounded-full bg-amber-100 text-amber-800 text-2xs font-bold">
          {r.gaps}
        </span>
      ) : (
        <span className="text-slate-300">—</span>
      ),
    sortValue: (r) => r.gaps,
  },
];

export function SystemsView() {
  const systems = usePlm(loadSystems, []);
  const snap = usePlm<PlmSnapshot>(loadSnapshot, []);

  if (!systems || !snap) {
    return <div className="p-6 text-sm text-slate-400">Loading systems…</div>;
  }

  const ctx = { kind: 'latest' as const };
  const rows: Row[] = systems.map((s) => {
    const stats = coverageStats(snap, ctx, s.ci.id);
    const phys = stats.physical;
    return {
      id: s.ci.id,
      number: s.number,
      name: s.name,
      category: s.category,
      rev: s.rev,
      status: s.status,
      phys,
      log: stats.logical,
      gaps: stats.uncovered + stats.orphans,
    };
  });

  const inReviewCns = snap.cns.filter((c) => c.status === 'In Review');
  const draftCount = snap.cns.filter((c) => c.status === 'Draft').length;
  const openCnIds = new Set(snap.cns.filter((c) => !cnIsClosed(c.status)).map((c) => c.id));
  const pendingDocRevs = snap.docRevisions.filter((dr) => openCnIds.has(dr.cnId)).length;

  return (
    <div className="flex flex-col h-full min-h-0 p-3 gap-3">
      <div className="grid grid-cols-4 gap-3 shrink-0">
        {[
          { label: 'System CIs', value: String(systems.length), sub: 'top-level breakdowns', icon: Package, tone: 'text-sky-600 bg-sky-50' },
          { label: 'Coverage Open', value: String(rows.reduce((a, r) => a + r.gaps, 0)), sub: 'gaps across systems', icon: Network, tone: 'text-emerald-600 bg-emerald-50' },
          { label: 'In Review CNs', value: String(inReviewCns.length), sub: `${draftCount} draft`, icon: AlertTriangle, tone: 'text-red-600 bg-red-50' },
          { label: 'Documents', value: String(snap.docs.length), sub: `${pendingDocRevs} pending rev`, icon: FileStack, tone: 'text-slate-600 bg-slate-100' },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-slate-200 rounded-lg shadow-panel px-3.5 py-2.5 flex items-center gap-3">
            <div className={`w-8 h-8 rounded flex items-center justify-center shrink-0 ${s.tone}`}>
              <s.icon size={16} strokeWidth={1.8} />
            </div>
            <div className="leading-tight">
              <div className="text-lg font-semibold text-slate-800 font-mono">{s.value}</div>
              <div className="text-xs text-slate-600">{s.label}</div>
              <div className="text-2xs text-slate-400">{s.sub}</div>
            </div>
          </div>
        ))}
      </div>
      <Panel title="System CI Register" className="flex-1 min-h-0">
        <DataTable rows={rows} columns={columns} rowKey={(r) => String(r.id)} rowRoute={(r) => ({ view: 'system', systemId: String(r.id), label: r.name })} />
      </Panel>
    </div>
  );
}
