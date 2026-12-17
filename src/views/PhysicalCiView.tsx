import { useState } from 'react';
import { useApp } from '@/state/appStore';
import { usePlm } from '@/plm/usePlm';
import { loadSnapshot } from '@/plm/loaders';
import { datasetsOf, docsFor, mappingRows, mdAt, metaMapFor, propertiesAt, revisionHistory } from '@/plm/adapter';
import type { PlmSnapshot } from '@/plm/connector';
import type { DatasetType, MappingRow, ResolutionContext } from '@/plm/types';
import type { DocRef, TreeRow } from '@/data/ui';
import { Panel } from '@/components/ui/Panel';
import { StatusBadge, RevChip } from '@/components/ui/Badges';
import { DocTable } from '@/components/ui/DocTable';
import { datasetDef, PROPERTY_CATALOG, type PropertyCategory } from '@/config/datasets';
import { DatasetContent } from '@/components/datasets/DatasetContent';

export function PhysicalCiView({ systemId, ciId }: { systemId: string; ciId: string }) {
  const id = Number(ciId);
  const [selected, setSelected] = useState<DatasetType | null>(null);

  const snap = usePlm<PlmSnapshot>(loadSnapshot, [systemId, ciId]);
  if (!snap) return <div className="p-6 text-sm text-slate-400">Loading part…</div>;

  const ctx = { kind: 'latest' as const };
  const ci = mdAt(snap, ctx, id);
  if (!ci.md) return <div className="p-6 text-sm text-slate-400">CI not found.</div>;

  const entries = datasetsOf(snap, ctx, id);
  const props = propertiesAt(snap, ctx, id);
  const activeEntry = entries.find((e) => e.dataset.datasetType === selected) ?? entries[0] ?? null;
  const activeDef = activeEntry ? datasetDef(activeEntry.dataset.datasetType) : null;

  const docSets = entries.filter((e) => datasetDef(e.dataset.datasetType).docSet);
  const docsBySet = new Map<number, DocRef[]>(docSets.map((e) => [e.dataset.id, docsFor(snap, ctx, id)]));

  return (
    <div className="flex flex-col h-full min-h-0 p-3 gap-3">
      {/* Top pane: identity only */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-panel px-4 py-3 flex items-center gap-4 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h1 className="text-base font-semibold text-slate-800">{ci.md.name}</h1>
            <span className="font-mono text-xs text-slate-500">{ci.md.number}</span>
          </div>
          <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
            <span>CI {id}</span>
            <span>·</span>
            <RevChip rev={ci.rev ?? '—'} />
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-[260px_1fr] gap-3">
        {/* Left column: Properties + functional links */}
        <div className="min-h-0 flex flex-col gap-3">
          <PropertiesPane values={props.values} rev={props.rev} />
          <FunctionalLinksPane snap={snap} ctx={ctx} systemId={Number(systemId)} physicalId={id} />
        </div>

        {/* Datasets pane: selector + content */}
        <Panel
          title={activeDef ? `${activeDef.label}${activeEntry?.rev ? ` · Rev ${activeEntry.rev}` : ''}` : 'Datasets'}
          className="min-h-0"
        >
          <DatasetContent
            snap={snap}
            ctx={ctx}
            ciId={id}
            systemId={systemId}
            entry={activeEntry}
            docsBySet={docsBySet}
            onSelect={setSelected}
            entries={entries}
          />
        </Panel>
      </div>
    </div>
  );
}

function PropertiesPane({ values, rev }: { values: Record<string, string> | null; rev: string | null }) {
  const groups = propertyGroups(values);
  return (
    <Panel title="Properties" className="min-h-0" right={rev ? <RevChipSmall rev={rev} /> : undefined}>
      {!values || groups.length === 0 ? (
        <p className="text-xs text-slate-400 italic p-3">No property values recorded.</p>
      ) : (
        <div className="overflow-auto flex-1 min-h-0 divide-y divide-slate-100">
          {groups.map((g) => (
            <div key={g.label} className="px-3 py-2">
              <div className="text-2xs font-semibold uppercase tracking-wide text-slate-400 mb-1">{g.label}</div>
              <dl className="space-y-0.5">
                {g.fields.map((f) => (
                  <div key={f.key} className="grid grid-cols-[minmax(0,110px)_1fr] gap-2">
                    <dt className="text-2xs text-slate-500 truncate">{f.label}</dt>
                    <dd className="text-xs text-slate-800 font-medium truncate">{f.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}

/** Only catalog fields with a non-empty value, grouped by category in catalog order. */
function propertyGroups(values: Record<string, string> | null): {
  label: string;
  fields: { key: string; label: string; value: string }[];
}[] {
  if (!values) return [];
  return PROPERTY_CATALOG.map((cat: PropertyCategory) => ({
    label: cat.label,
    fields: cat.fields
      .filter((f) => values[f.key] !== undefined && values[f.key] !== '')
      .map((f) => ({ key: f.key, label: f.label, value: values[f.key] })),
  })).filter((g) => g.fields.length > 0);
}

function RevChipSmall({ rev }: { rev: string }) {
  return <span className="font-mono text-2xs text-slate-400">Rev {rev}</span>;
}

/** Functional CIs this physical CI implements, from the system's mapping register. */
function FunctionalLinksPane({
  snap,
  ctx,
  systemId,
  physicalId,
}: {
  snap: PlmSnapshot;
  ctx: ResolutionContext;
  systemId: number;
  physicalId: number;
}) {
  const navigate = useApp((s) => s.navigate);
  const register = mappingRows(snap, ctx, systemId);
  const rows: MappingRow[] = (register?.rows ?? []).filter((r) => r.physicalId === physicalId);
  const names = metaMapFor(snap, ctx, rows.map((r) => r.functionalId));
  return (
    <Panel title="Links to Functional Architecture" className="min-h-0 shrink-0 max-h-56">
      {rows.length === 0 ? (
        <p className="text-xs text-slate-400 italic p-3">Not mapped to any functional CI.</p>
      ) : (
        <ul className="divide-y divide-slate-100 overflow-auto">
          {rows.map((r, i) => {
            const m = names.get(r.functionalId);
            return (
              <li key={i}>
                <button
                  onClick={() => navigate({ view: 'logicalCi', systemId: String(systemId), ciId: String(r.functionalId), label: names.get(r.functionalId)?.name })}
                  className="w-full text-left px-3 py-1.5 hover:bg-sky-50/70 transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-2xs text-slate-500">{m?.number ?? '—'}</span>
                    <span className="text-xs text-slate-800 truncate">{m?.name ?? `CI ${r.functionalId}`}</span>
                  </div>
                  {r.note && <p className="text-2xs text-slate-400 mt-0.5 truncate">{r.note}</p>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
