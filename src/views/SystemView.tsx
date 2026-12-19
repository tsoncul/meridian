import { useState } from 'react';
import { GitPullRequest, Download, Table2, Network, FileText } from 'lucide-react';
import { useApp } from '@/state/appStore';
import { usePlm } from '@/plm/usePlm';
import { loadSnapshot } from '@/plm/loaders';
import {
  bomDatasetType,
  bomTable,
  coverageOfLogical,
  coverageOfPhysical,
  docsFor,
  functionalTree,
  lookupOf,
  mappingRows,
  mdAt,
  metaMapFor,
  pendingCiIds,
  propertiesAt,
} from '@/plm/adapter';
import type { PlmSnapshot } from '@/plm/connector';
import { Panel } from '@/components/ui/Panel';
import { StatusBadge, RevChip } from '@/components/ui/Badges';
import { BomTree } from '@/components/bom/BomTree';
import { DataTable } from '@/components/ui/DataTable';
import type { Column } from '@/components/ui/DataTable';
import { CoverageDot } from '@/components/ui/Coverage';
import { DocTable } from '@/components/ui/DocTable';
import type { BomKind, TreeRow } from '@/data/ui';

const bomDescriptions: Record<BomKind, string> = {
  EBOM: 'As-designed structure. Physical CIs from engineering.',
  MBOM: 'As-planned structure. Manufacturing order with operations.',
  SBOM: 'As-serviced structure. Spares and service kits.',
};

export function SystemView({ systemId }: { systemId: string }) {
  const ciId = Number(systemId);
  const navigate = useApp((s) => s.navigate);
  const activeTab = (useApp((s) => s.route.bomKind ?? 'EBOM')) as BomKind;
  const [mode, setMode] = useState<'tree' | 'flat'>('tree');
  const [activeDoc, setActiveDoc] = useState<number | null>(null);

  const snap = usePlm<PlmSnapshot>(loadSnapshot, [systemId]);
  if (!snap) return <div className="p-6 text-sm text-slate-400">Loading system…</div>;

  const ctx = { kind: 'latest' as const };
  const sys = mdAt(snap, ctx, ciId);
  if (!sys.md) return <div className="p-6 text-sm text-slate-400">System not found.</div>;
  const register = mappingRows(snap, ctx, ciId);

  const bom = bomTable(snap, ctx, ciId, activeTab);
  const func = functionalTree(snap, ctx, ciId);
  const meta = metaMapFor(
    snap,
    ctx,
    Array.from(new Set([...(bom?.rows ?? []), ...(func?.rows ?? [])].map((r) => r.ciId))),
  );
  const pendingSet = pendingCiIds(snap, Array.from(meta.keys()));

  const propsByCi = new Map<number, Record<string, string> | null>(
    Array.from(meta.keys()).map((id) => [id, propertiesAt(snap, ctx, id).values]),
  );

  const rows = bom?.rows ?? [];
  const docs = docsFor(snap, ctx, ciId);

  const columns: Column<TreeRow>[] = [
    {
      key: 'pn',
      header: 'CI Number',
      width: '140px',
      render: (r) => (
        <span style={{ paddingLeft: r.depth * 16 }} className="font-mono text-slate-800 font-medium">
          {meta.get(r.ciId)?.number ?? `CI ${r.ciId}`}
        </span>
      ),
      sortValue: (r) => meta.get(r.ciId)?.number ?? '',
    },
    {
      key: 'name',
      header: 'Name',
      render: (r) => <span className="text-slate-700">{meta.get(r.ciId)?.name}</span>,
      sortValue: (r) => meta.get(r.ciId)?.name ?? '',
    },
    {
      key: 'qty',
      header: 'Qty',
      width: '60px',
      align: 'right',
      render: (r) => <span className="font-mono">{r.qty}</span>,
      sortValue: (r) => r.qty,
    },
    {
      key: 'ref',
      header: activeTab === 'MBOM' ? 'Operation' : 'Ref Des',
      width: '100px',
      render: (r) => <span className="font-mono text-2xs text-slate-500">{r.refDes ?? '—'}</span>,
      sortValue: (r) => r.refDes ?? '',
    },
    {
      key: 'cov',
      header: 'Cov',
      width: '50px',
      render: (r) => <CoverageDot state={coverageOfPhysical(register?.rows, r.ciId)} />,
    },
  ];

  const openDoc = docs.find((d) => d.id === activeDoc);
  const topFuncCount = func?.rows.filter((r) => r.depth === 1).length ?? 0;

  return (
    <div className="flex flex-col h-full min-h-0 p-3 gap-3">
      <div className="bg-white border border-slate-200 rounded-lg shadow-panel px-4 py-3 flex items-center gap-4 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h1 className="text-base font-semibold text-slate-800">{sys.md.name}</h1>
            <StatusBadge status={sys.md.status} />
          </div>
          <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
            <span className="font-mono font-medium text-slate-600">{sys.md.number}</span>
            <span>·</span>
            <span>{sys.md.category}</span>
            <span>·</span>
            <RevChip rev={sys.rev ?? '—'} />
            {register && (
              <>
                <span>·</span>
                <span className="font-mono text-2xs">Mapping Register Rev {register.rev ?? '—'}</span>
              </>
            )}
          </div>
        </div>
        <div className="flex-1" />
        <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 text-white text-xs font-medium hover:bg-slate-700 transition-colors">
          <GitPullRequest size={13} /> New Change
        </button>
        <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors">
          <Download size={13} /> Export
        </button>
      </div>

      <div className="flex items-center gap-4 border-b border-slate-200 shrink-0">
        {(['EBOM', 'MBOM', 'SBOM'] as BomKind[]).filter((k) => Boolean(lookupOf(snap).getDataset(ciId, bomDatasetType[k]))).map((k) => (
          <button
            key={k}
            onClick={() => navigate({ view: 'system', systemId, bomKind: k, label: sys.md?.name })}
            className={`pb-2 text-xs font-medium border-b-2 -mb-px transition-colors ${
              activeTab === k ? 'border-sky-600 text-sky-700' : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Physical · {k}
          </button>
        ))}
        <button
          onClick={() => navigate({ view: 'coverage', systemId, label: sys.md?.name })}
          className="pb-2 text-xs font-medium border-b-2 -mb-px border-transparent text-slate-500 hover:text-slate-700 transition-colors flex items-center gap-1"
        >
          <Network size={12} /> Coverage
        </button>
        <div className="flex-1" />
        <span className="text-2xs text-slate-400 font-mono pb-2">{bomDescriptions[activeTab]}</span>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-[1fr_320px] gap-3">
        <Panel
          title={`Physical · ${activeTab} — ${rows.length} lines`}
          right={
            <div className="flex items-center rounded border border-slate-200 overflow-hidden">
              <button
                onClick={() => setMode('tree')}
                className={`flex items-center gap-1 px-2 py-0.5 text-2xs font-medium ${mode === 'tree' ? 'bg-slate-800 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}
              >
                <Network size={11} /> Tree
              </button>
              <button
                onClick={() => setMode('flat')}
                className={`flex items-center gap-1 px-2 py-0.5 text-2xs font-medium ${mode === 'flat' ? 'bg-slate-800 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}
              >
                <Table2 size={11} /> Flat
              </button>
            </div>
          }
        >
          {mode === 'tree' ? (
            <BomTree
              rows={rows}
              meta={meta}
              kind={activeTab}
              mappingRows={register?.rows}
              propsByCi={propsByCi}
              pendingCiIds={pendingSet}
              onOpenCi={(id) => navigate({ view: 'physicalCi', systemId, ciId: String(id), label: meta.get(id)?.name })}
            />
          ) : (
            <DataTable rows={rows} columns={columns} rowKey={(r) => `${r.ciId}:${r.depth}:${r.refDes ?? ''}`} rowRoute={(r) => ({ view: 'physicalCi', systemId, ciId: String(r.ciId), label: meta.get(r.ciId)?.name })} />
          )}
        </Panel>

        <div className="flex flex-col gap-3 min-h-0">
          <Panel title="Functional Architecture" className="min-h-0 flex-1">
            <div className="overflow-auto flex-1 min-h-0">
              {topFuncCount === 0 ? (
                <p className="text-xs text-slate-400 italic p-4 text-center">No functional breakdown captured.</p>
              ) : (
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-2xs uppercase tracking-wide text-slate-500 border-b border-slate-200">
                      <th className="text-left font-medium px-3 py-1.5">Function</th>
                      <th className="text-left font-medium px-2 py-1.5 w-10" title="Coverage">Cov</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(func?.rows ?? []).map((n) => {
                      const m = meta.get(n.ciId);
                      if (!m) return null;
                      return (
                        <tr
                          key={`${n.ciId}:${n.depth}`}
                          onClick={() => navigate({ view: 'logicalCi', systemId, ciId: String(n.ciId), label: m?.name })}
                          className="border-b border-slate-100 last:border-0 cursor-pointer hover:bg-emerald-50/50 transition-colors"
                        >
                          <td className="px-3 py-1" style={{ paddingLeft: n.depth * 16 + 12 }}>
                            <span className="font-mono text-2xs text-slate-500 mr-1.5">{m?.number}</span>
                            <span className="text-slate-700">{m?.name}</span>
                          </td>
                          <td className="px-2 py-1"><CoverageDot state={coverageOfLogical(register?.rows, n.ciId)} /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </Panel>

          <Panel title="System Documents" className="shrink-0 max-h-60">
            {openDoc ? (
              <div className="p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 truncate">{openDoc.name}</span>
                  <button onClick={() => setActiveDoc(null)} className="text-2xs text-slate-500 hover:text-slate-700 underline underline-offset-2">back</button>
                </div>
                <div className="mt-2 rounded border border-slate-200 bg-slate-50 flex items-center justify-center h-24">
                  <FileText size={24} className="text-slate-300" />
                  <span className="ml-2 text-2xs text-slate-400">Preview · Rev {openDoc.rev}</span>
                </div>
              </div>
            ) : (
              <div className="overflow-auto max-h-52">
                <DocTable items={docs} onOpen={(d) => setActiveDoc(d.id)} />
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
