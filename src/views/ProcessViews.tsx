import { usePlm } from '@/plm/usePlm';
import { loadCns, loadDocs } from '@/plm/loaders';
import type { PlmSnapshot } from '@/plm/connector';
import { Panel } from '@/components/ui/Panel';
import { DataTable } from '@/components/ui/DataTable';
import type { Column } from '@/components/ui/DataTable';
import { ChangeBadge, PriorityBadge, StatusBadge } from '@/components/ui/Badges';
import { DocIcon, DocLabel } from '@/components/ui/DocIcon';
import type { Cn } from '@/plm/types';
import type { ChangeStatus } from '@/data/ui';

const columns: Column<Cn>[] = [
  {
    key: 'number',
    header: 'ID',
    width: '110px',
    render: (r) => <span className="font-mono text-slate-800 font-medium">{r.number}</span>,
    sortValue: (r) => r.number,
  },
  {
    key: 'title',
    header: 'Title',
    render: (r) => <span className="text-slate-800">{r.title}</span>,
    sortValue: (r) => r.title,
  },
  {
    key: 'cnType',
    header: 'Type',
    width: '90px',
    render: (r) => <span className="font-mono text-2xs text-slate-500">{r.cnType}</span>,
    sortValue: (r) => r.cnType,
  },
  {
    key: 'priority',
    header: 'Priority',
    width: '90px',
    render: (r) => <PriorityBadge priority={r.priority} />,
    sortValue: (r) => r.priority,
  },
  {
    key: 'status',
    header: 'Status',
    width: '110px',
    render: (r) => <ChangeBadge status={r.status} />,
    sortValue: (r) => r.status,
  },
  {
    key: 'raisedBy',
    header: 'Raised By',
    width: '110px',
    render: (r) => <span className="text-slate-600">{r.raisedBy}</span>,
    sortValue: (r) => r.raisedBy,
  },
  {
    key: 'date',
    header: 'Date',
    width: '100px',
    align: 'right',
    render: (r) => <span className="font-mono text-2xs text-slate-500">{r.date}</span>,
    sortValue: (r) => r.date,
  },
];

export function ChangesView() {
  const cns = usePlm(loadCns, []);

  if (!cns) return <div className="p-6 text-sm text-slate-400">Loading changes…</div>;

  return (
    <div className="flex flex-col h-full min-h-0 p-3 gap-3">
      <Panel title="Change Register — CM2" className="flex-1 min-h-0">
        <DataTable rows={cns} columns={columns} rowKey={(r) => String(r.id)} rowRoute={(r) => ({ view: 'changeDetail', changeId: String(r.id), label: `${r.number} ${r.title}` })} initialSort={{ key: 'date', dir: 'desc' }} />
      </Panel>
    </div>
  );
}

export function DocumentsView() {
  const docs = usePlm(loadDocs, []);

  if (!docs) return <div className="p-6 text-sm text-slate-400">Loading documents…</div>;

  return (
    <div className="flex flex-col h-full min-h-0 p-3 gap-3">
      <Panel title={`Document Vault — ${docs.length} files`} className="flex-1 min-h-0">
        <div className="overflow-auto flex-1 min-h-0">
          <table className="w-full text-xs">
            <thead className="sticky top-0">
              <tr className="bg-slate-50 border-b border-slate-200 text-2xs uppercase tracking-wide text-slate-500">
                <th className="text-left font-medium px-3 py-1.5">Document</th>
                <th className="text-left font-medium px-3 py-1.5 w-14">Type</th>
                <th className="text-left font-medium px-3 py-1.5 w-16">Rev</th>
                <th className="text-left font-medium px-3 py-1.5 w-28">Status</th>
                <th className="text-right font-medium px-3 py-1.5 w-20">Size</th>
                <th className="text-right font-medium px-3 py-1.5 w-24">Updated</th>
              </tr>
            </thead>
            <tbody>
              {docs.map((d) => (
                <tr key={d.id} className="border-b border-slate-100 last:border-0 hover:bg-sky-50/70 transition-colors">
                  <td className="px-3 py-1">
                    <span className="flex items-center gap-2">
                      <DocIcon kind={d.kind} />
                      <span className="text-slate-700">{d.docNumber}</span>
                    </span>
                  </td>
                  <td className="px-3 py-1 font-mono text-2xs text-slate-500"><DocLabel kind={d.kind} /></td>
                  <td className="px-3 py-1 font-mono text-slate-600">{d.rev}</td>
                  <td className="px-3 py-1"><StatusBadge status={d.status} /></td>
                  <td className="px-3 py-1 text-right text-slate-500">{d.size}</td>
                  <td className="px-3 py-1 text-right font-mono text-2xs text-slate-500">{d.updated}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
