import { useState } from 'react';
import type { ReactNode } from 'react';
import { FileText, Package } from 'lucide-react';
import { lookupOf } from '@/plm/adapter';
import { resolveRevisionSync } from '@/plm/resolver';
import { mappingRows, mdAt, revisionHistory } from '@/plm/adapter';
import type { CiDatasetEntry, PlmSnapshot } from '@/plm/adapter';
import type { DatasetType, ResolutionContext } from '@/plm/types';
import type { DocRef } from '@/data/ui';
import { datasetDef } from '@/config/datasets';
import { DocTable } from '@/components/ui/DocTable';
import { StatusBadge } from '@/components/ui/Badges';
import { BomTableLite } from '@/components/datasets/BomTableLite';

/**
 * Renders the content of a selected dataset inside the Datasets panel, according to
 * its registry render kind. A left selector lists every dataset the CI owns.
 */
export function DatasetContent({
  snap,
  ctx,
  ciId,
  systemId,
  entry,
  entries,
  docsBySet,
  onSelect,
}: {
  snap: PlmSnapshot;
  ctx: ResolutionContext;
  ciId: number;
  systemId: string;
  entry: CiDatasetEntry | null;
  entries: CiDatasetEntry[];
  docsBySet: Map<number, DocRef[]>;
  onSelect: (type: DatasetType) => void;
}) {
  if (!entry) {
    return <p className="text-xs text-slate-400 italic p-3">This CI has no datasets.</p>;
  }

  const def = datasetDef(entry.dataset.datasetType);
  const docs = docsBySet.get(entry.dataset.id) ?? [];

  return (
    <div className="flex-1 min-h-0 flex">
      <DatasetSelector entries={entries} active={entry.dataset.datasetType} onSelect={onSelect} />
      <div className="flex-1 min-h-0 flex flex-col border-l border-slate-200">
        {def.render === 'metadata' && <MetadataContent snap={snap} ctx={ctx} ciId={ciId} />}
        {def.render === 'documents' && <DocumentsContent docs={docs} />}
        {def.render === 'bom' && <BomContent snap={snap} ctx={ctx} entry={entry} systemId={systemId} />}
        {def.render === 'mapping' && <MappingContent snap={snap} ctx={ctx} ciId={ciId} />}
        {def.render === 'properties' && (
          <p className="text-xs text-slate-400 italic p-3">Property values are shown in the Properties pane.</p>
        )}
        {def.docSet && def.render !== 'documents' && docs.length > 0 && (
          <div className="border-t border-slate-200 shrink-0 max-h-48 overflow-auto">
            <div className="px-3 pt-2 pb-1 text-2xs font-semibold uppercase tracking-wide text-slate-400">
              Attached documents
            </div>
            <DocTable items={docs} />
          </div>
        )}
      </div>
    </div>
  );
}

function DatasetSelector({
  entries,
  active,
  onSelect,
}: {
  entries: CiDatasetEntry[];
  active: DatasetType;
  onSelect: (type: DatasetType) => void;
}) {
  return (
    <nav className="w-40 shrink-0 overflow-auto py-2 border-r border-slate-100">
      <ul>
        {entries.map((e) => {
          const def = datasetDef(e.dataset.datasetType);
          const isActive = e.dataset.datasetType === active;
          return (
            <li key={e.dataset.id}>
              <button
                onClick={() => onSelect(e.dataset.datasetType)}
                className={`w-full text-left px-3 py-1.5 flex items-center gap-2 transition-colors ${
                  isActive ? 'bg-sky-50 text-sky-800 border-r-2 border-sky-600' : 'hover:bg-slate-50 text-slate-600'
                }`}
              >
                <span className="text-xs font-medium truncate">{def.label}</span>
                {e.rev && <span className="ml-auto font-mono text-2xs text-slate-400">{e.rev}</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[140px_1fr] gap-3 px-3 py-2">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}

function MetadataContent({ snap, ctx, ciId }: { snap: PlmSnapshot; ctx: ResolutionContext; ciId: number }) {
  const ci = mdAt(snap, ctx, ciId);
  const history = revisionHistory(snap, ctx, ciId);
  if (!ci.md) return <p className="text-xs text-slate-400 italic p-3">No metadata revision in this context.</p>;
  return (
    <div className="flex-1 min-h-0 overflow-auto">
      <dl className="divide-y divide-slate-100">
        <Row label="Status"><StatusBadge status={ci.md.status} /></Row>
        {ci.md.description && (
          <Row label="Description"><span className="text-xs text-slate-700">{ci.md.description}</span></Row>
        )}
        {(ci.md.requirements ?? []).map((r) => (
          <Row key={r.label} label={r.label}>
            <span className="text-xs text-slate-800 font-medium">{r.value}</span>
          </Row>
        ))}
        {history.map((h, i) => (
          <Row key={`${h.rev}-${h.cnNumber}-${i}`} label={`Rev ${h.rev}`}>
            <span className="text-xs text-slate-600">{h.status} · {h.cnNumber} · {h.date}</span>
          </Row>
        ))}
      </dl>
    </div>
  );
}

function DocumentsContent({ docs }: { docs: DocRef[] }) {
  const [openDoc, setOpenDoc] = useState<DocRef | null>(null);
  if (openDoc) {
    return (
      <div className="p-3 flex-1 min-h-0">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-700 truncate">{openDoc.name}</span>
          <button onClick={() => setOpenDoc(null)} className="text-2xs text-slate-500 hover:text-slate-700 underline underline-offset-2">
            back
          </button>
        </div>
        <div className="mt-2 rounded border border-slate-200 bg-slate-50 flex items-center justify-center h-64">
          <FileText size={24} className="text-slate-300" />
          <span className="ml-2 text-2xs text-slate-400">Preview · Rev {openDoc.rev}</span>
        </div>
      </div>
    );
  }
  return (
    <div className="overflow-auto flex-1 min-h-0">
      <DocTable items={docs} onOpen={setOpenDoc} />
    </div>
  );
}

interface BomLineLite {
  ciId: number;
  qty: number;
  refDes?: string;
}

function BomContent({ snap, ctx, entry, systemId }: { snap: PlmSnapshot; ctx: ResolutionContext; entry: CiDatasetEntry; systemId: string }) {
  // Single level only: the lines of this CI's own BOM dataset revision, no traversal.
  const lookup = lookupOf(snap);
  const { revision } = resolveRevisionSync(lookup, entry.dataset.id, ctx);
  const lines = ((revision?.payload as BomLineLite[] | undefined) ?? []).filter((l) => l && typeof l.ciId === 'number');
  if (lines.length === 0) {
    return (
      <p className="text-xs text-slate-400 italic p-3 flex items-center gap-2">
        <Package size={12} /> No lines in this dataset revision.
      </p>
    );
  }
  return (
    <div className="overflow-auto flex-1 min-h-0">
      <BomTableLite
        snap={snap}
        ctx={ctx}
        rows={lines.map((l) => ({ ...l, depth: 1, hasKids: false }))}
        systemId={systemId}
        targetView={entry.dataset.datasetType === 'BF' ? 'logicalCi' : 'physicalCi'}
      />
    </div>
  );
}

function MappingContent({ snap, ctx, ciId }: { snap: PlmSnapshot; ctx: ResolutionContext; ciId: number }) {
  const register = mappingRows(snap, ctx, ciId);
  const rows = register?.rows ?? [];
  if (rows.length === 0) {
    return <p className="text-xs text-slate-400 italic p-3">No mappings recorded.</p>;
  }
  return (
    <div className="overflow-auto flex-1 min-h-0">
      <ul className="divide-y divide-slate-100">
        {rows.map((r, i) => (
          <li key={i} className="px-3 py-1.5 flex items-center gap-2">
            <span className="font-mono text-2xs text-slate-500">{r.functionalId}</span>
            <span className="text-xs text-slate-800">{r.kind}</span>
            {r.note && <span className="ml-auto text-2xs text-slate-400 truncate max-w-[40%]">{r.note}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
