import { ArrowRight, User, Package, GitBranch } from 'lucide-react';
import { useApp } from '@/state/appStore';
import { usePlm } from '@/plm/usePlm';
import { loadSnapshot, loadSystems } from '@/plm/loaders';
import { cnDetail, findOwningSystemId } from '@/plm/adapter';
import type { PlmSnapshot } from '@/plm/connector';
import { Panel } from '@/components/ui/Panel';
import { ChangeBadge, PriorityBadge } from '@/components/ui/Badges';
import { DocTable } from '@/components/ui/DocTable';

const stages = [
  { key: 'Draft', label: 'Draft' },
  { key: 'In Review', label: 'Review' },
  { key: 'Closed', label: 'Closed' },
  { key: 'Implemented', label: 'Implemented' },
];

const stageStyles: Record<string, string> = {
  Draft: 'bg-slate-200 text-slate-600',
  'In Review': 'bg-amber-400 text-amber-900',
  Closed: 'bg-sky-400 text-sky-900',
  Implemented: 'bg-emerald-400 text-emerald-900',
};

export function ChangeDetailView({ changeId }: { changeId: string }) {
  const navigate = useApp((s) => s.navigate);
  const cnId = Number(changeId);

  const snap = usePlm<PlmSnapshot>(loadSnapshot, [changeId]);
  const systems = usePlm(loadSystems, []);
  if (!snap || !systems) return <div className="p-6 text-sm text-slate-400">Loading change…</div>;

  const cn = snap.cns.find((c) => c.id === cnId);
  if (!cn) return <div className="p-6 text-sm text-slate-400">Change not found.</div>;
  const detail = cnDetail(snap, cn);

  const stageIdx = stages.findIndex((s) => s.key === cn.status);
  const systemIds = systems.map((s) => s.ci.id);
  const ownerOf = (ciId: number) => findOwningSystemId(snap, { kind: 'pending' }, systemIds, ciId);

  return (
    <div className="flex flex-col h-full min-h-0 p-3 gap-3">
      <div className="bg-white border border-slate-200 rounded-lg shadow-panel px-4 py-3 flex items-center gap-4 shrink-0">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-base font-semibold font-mono text-slate-800">{cn.number}</h1>
            <ChangeBadge status={cn.status} />
            <PriorityBadge priority={cn.priority} />
            <span className="font-mono text-2xs text-slate-500 bg-slate-100 border border-slate-200 rounded px-1.5 py-0.5">{cn.cnType}</span>
          </div>
          <p className="text-sm text-slate-600 mt-0.5">{cn.title}</p>
        </div>
        <div className="flex-1" />
        <div className="text-xs text-slate-500 flex items-center gap-1.5">
          <User size={12} /> {cn.raisedBy} · {cn.date}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg shadow-panel px-4 py-3 shrink-0">
        <div className="flex items-center">
          {stages.map((s, i) => (
            <div key={s.key} className={`flex items-center ${i < stages.length - 1 ? 'flex-1' : ''}`}>
              <div className="flex items-center gap-1.5">
                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-2xs font-bold ${stageIdx >= i ? stageStyles[s.key] : 'bg-slate-100 text-slate-400 border border-slate-200'}`}>
                  {i + 1}
                </span>
                <span className={`text-xs font-medium ${stageIdx >= i ? 'text-slate-700' : 'text-slate-400'}`}>{s.label}</span>
              </div>
              {i < stages.length - 1 && (
                <div className="flex-1 mx-2">
                  <ArrowRight size={14} className={stageIdx > i ? 'text-slate-400' : 'text-slate-200'} />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-[1fr_300px] grid-rows-2 gap-3">
        <Panel title="Reason for Change" className="min-h-0">
          <p className="text-xs text-slate-700 leading-relaxed p-3">{cn.reason}</p>
        </Panel>

        <Panel title="Approvals" className="row-span-2 min-h-0">
          <ul className="divide-y divide-slate-100 overflow-auto flex-1 min-h-0">
            {cn.approvals.map((a) => (
              <li key={a.name} className="px-3 py-2.5 flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-2xs font-semibold text-slate-600 shrink-0">
                  {a.name.split(' ').map((x) => x[0]).join('')}
                </div>
                <div className="min-w-0">
                  <div className="text-xs text-slate-800 font-medium">{a.name}</div>
                  <div className="text-2xs text-slate-500">{a.role}</div>
                </div>
                <span
                  className={`ml-auto inline-flex px-1.5 py-0.5 rounded border text-2xs font-medium ${
                    a.state === 'Approved'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                      : a.state === 'Pending'
                        ? 'bg-amber-50 text-amber-700 border-amber-300'
                        : 'bg-red-50 text-red-700 border-red-300'
                  }`}
                >
                  {a.state}
                </span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Affected Physical CIs" className="min-h-0">
          <div className="overflow-auto flex-1 min-h-0">
            <ul className="divide-y divide-slate-100">
              {detail.items.map((m) => {
                const ownerId = ownerOf(m.id);
                return (
                  <li
                    key={m.id}
                    className={`px-3 py-1.5 flex items-center gap-2 ${
                      ownerId ? 'hover:bg-sky-50/70 transition-colors cursor-pointer' : 'text-slate-400'
                    }`}
                    onClick={ownerId ? () => navigate({ view: 'physicalCi', systemId: String(ownerId), ciId: String(m.id), label: m.name }) : undefined}
                  >
                    <Package size={12} className={`shrink-0 ${ownerId ? 'text-slate-400' : 'text-slate-300'}`} />
                    <span className="font-mono text-xs text-slate-800 font-medium">{m.number}</span>
                    <span className="text-xs text-slate-600 truncate">{m.name}</span>
                    <span className="ml-auto font-mono text-2xs text-slate-400">Rev {m.rev}</span>
                  </li>
                );
              })}
              {detail.items.length === 0 && <li className="px-3 py-2 text-2xs text-slate-400 italic">No physical CIs affected.</li>}
            </ul>
          </div>
        </Panel>

        <Panel title="Affected Logical CIs & Documents" className="min-h-0">
          <div className="overflow-auto flex-1 min-h-0 divide-y divide-slate-100">
            {detail.functions.length > 0 && (
              <div className="px-3 py-2 flex flex-wrap gap-1.5">
                {detail.functions.map((m) => {
                  const ownerId = ownerOf(m.id);
                  return (
                    <button
                      key={m.id}
                      onClick={ownerId ? () => navigate({ view: 'logicalCi', systemId: String(ownerId), ciId: String(m.id), label: m.name }) : undefined}
                      disabled={!ownerId}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-2xs transition-colors ${
                        ownerId
                          ? 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                          : 'border-slate-100 bg-white text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <GitBranch size={10} /> {m.number} {m.name}
                    </button>
                  );
                })}
              </div>
            )}
            <DocTable items={detail.docs} />
          </div>
        </Panel>
      </div>
    </div>
  );
}
