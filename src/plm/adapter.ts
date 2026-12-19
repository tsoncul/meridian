// View-facing adapter: derives the UI shapes the screens need from a connector
// snapshot via the sync resolver. Views depend on this module, never on raw payloads.
import { resolveMappingSync, resolveRevisionSync, closedCnIdsForContext, resolveTreeSync } from './resolver';
import type { SyncLookup } from './resolver';
import type { PlmConnector, PlmSnapshot } from './connector';
import type {
  Cn,
  Dataset,
  DatasetRevision,
  DatasetType,
  DocLinkPayload,
  DocRevision,
  DocSummary,
  MappingRow,
  MdPayload,
  PrPayload,
  ResolutionContext,
} from './types';
import { datasetOrder } from '@/config/datasets';
import type { BomKind, CiMeta, Coverage, DocRef, TreeRow } from '@/data/ui';

export const bomDatasetType: Record<BomKind, DatasetType> = { EBOM: 'BE', MBOM: 'BM', SBOM: 'BS' };

export type { PlmSnapshot };

const lookupCache = new WeakMap<PlmSnapshot, SyncLookup>();

export function lookupOf(snap: PlmSnapshot): SyncLookup {
  const cached = lookupCache.get(snap);
  if (cached) return cached;
  const datasetIndex = new Map(snap.datasets.map((d) => [`${d.ciId}:${d.datasetType}`, d] as const));
  const revs = new Map<number, DatasetRevision[]>();
  for (const r of snap.revisions) {
    const list = revs.get(r.datasetId) ?? [];
    list.push(r);
    revs.set(r.datasetId, list);
  }
  const lookup: SyncLookup = {
    getDataset: (ciId, type) => datasetIndex.get(`${ciId}:${type}`) ?? null,
    getRevisions: (id) => revs.get(id) ?? [],
    listCns: () => snap.cns,
  };
  lookupCache.set(snap, lookup);
  return lookup;
}

export interface MdAt {
  md: MdPayload | null;
  rev: string | null;
}

export function mdAt(snap: PlmSnapshot, ctx: ResolutionContext, ciId: number): MdAt {
  const lookup = lookupOf(snap);
  const ds = lookup.getDataset(ciId, 'MD');
  if (!ds) return { md: null, rev: null };
  const { revision } = resolveRevisionSync(lookup, ds.id, ctx);
  return { md: (revision?.payload as MdPayload | undefined) ?? null, rev: revision?.rev ?? null };
}

export interface PrAt {
  values: Record<string, string> | null;
  rev: string | null;
}

export function propertiesAt(snap: PlmSnapshot, ctx: ResolutionContext, ciId: number): PrAt {
  const lookup = lookupOf(snap);
  const ds = lookup.getDataset(ciId, 'PR');
  if (!ds) return { values: null, rev: null };
  const { revision } = resolveRevisionSync(lookup, ds.id, ctx);
  return { values: (revision?.payload as PrPayload | undefined)?.values ?? null, rev: revision?.rev ?? null };
}

export interface CiDatasetEntry {
  dataset: Dataset;
  rev: string | null;
  cnId: number | null;
}

/** All datasets a CI owns, in registry order, with their resolved revision at ctx. */
export function datasetsOf(snap: PlmSnapshot, ctx: ResolutionContext, ciId: number): CiDatasetEntry[] {
  const lookup = lookupOf(snap);
  return snap.datasets
    .filter((d) => d.ciId === ciId)
    .sort((a, b) => datasetOrder(a.datasetType) - datasetOrder(b.datasetType) || a.id - b.id)
    .map((dataset) => {
      const { revision } = resolveRevisionSync(lookup, dataset.id, ctx);
      return { dataset, rev: revision?.rev ?? null, cnId: revision?.cnId ?? null };
    });
}

export function metaMapFor(snap: PlmSnapshot, ctx: ResolutionContext, ciIds: number[]): Map<number, CiMeta> {
  const out = new Map<number, CiMeta>();
  for (const id of ciIds) {
    const { md, rev } = mdAt(snap, ctx, id);
    if (md) out.set(id, { id, number: md.number, name: md.name, rev: rev ?? '—', status: md.status, md });
  }
  return out;
}

export interface BomTable {
  rows: TreeRow[];
  rev: string | null;
}

function toRows(tree: ReturnType<typeof resolveTreeSync>): TreeRow[] {
  const out: TreeRow[] = [];
  const walk = (nodes: ReturnType<typeof resolveTreeSync>['children'], depth: number, parentId?: number) => {
    for (const { line, children } of nodes) {
      out.push({
        ciId: line.ciId,
        depth,
        qty: line.qty,
        refDes: line.refDes,
        hasKids: children.length > 0,
        parentId,
      });
      walk(children, depth + 1, line.ciId);
    }
  };
  walk(tree.children, 1);
  return out;
}

export function bomTable(snap: PlmSnapshot, ctx: ResolutionContext, systemCiId: number, kind: BomKind): BomTable | null {
  const type = bomDatasetType[kind];
  if (!lookupOf(snap).getDataset(systemCiId, type)) return null;
  const tree = resolveTreeSync(lookupOf(snap), systemCiId, type, ctx);
  return { rows: toRows(tree), rev: tree.rev };
}

export function functionalTree(snap: PlmSnapshot, ctx: ResolutionContext, systemCiId: number): BomTable | null {
  if (!lookupOf(snap).getDataset(systemCiId, 'BF')) return null;
  const tree = resolveTreeSync(lookupOf(snap), systemCiId, 'BF', ctx);
  return { rows: toRows(tree), rev: tree.rev };
}

export function mappingRows(snap: PlmSnapshot, ctx: ResolutionContext, systemCiId: number): { rows: MappingRow[]; rev: string | null } | null {
  const ds = lookupOf(snap).getDataset(systemCiId, 'MR');
  if (!ds) return null;
  const { rows, rev } = resolveMappingSync(lookupOf(snap), systemCiId, ctx);
  return { rows, rev };
}

export function coverageStats(snap: PlmSnapshot, ctx: ResolutionContext, systemCiId: number): {
  physical: number;
  logical: number;
  uncovered: number;
  orphans: number;
} {
  const be = bomTable(snap, ctx, systemCiId, 'EBOM');
  const bf = functionalTree(snap, ctx, systemCiId);
  const mr = mappingRows(snap, ctx, systemCiId);
  const physIds = new Set(be?.rows.map((r) => r.ciId) ?? []);
  const funcIds = new Set(bf?.rows.map((r) => r.ciId) ?? []);
  const mappedPhys = new Set(mr?.rows.map((r) => r.physicalId) ?? []);
  const mappedFunc = new Set(mr?.rows.map((r) => r.functionalId) ?? []);
  return {
    physical: physIds.size,
    logical: funcIds.size,
    uncovered: [...funcIds].filter((id) => !mappedFunc.has(id)).length,
    orphans: [...physIds].filter((id) => !mappedPhys.has(id)).length,
  };
}

/** CIs whose newest pending revision differs from the baseline (amber "changed" marker). */
export function pendingCiIds(snap: PlmSnapshot, ciIds: number[]): Set<number> {
  const lookup = lookupOf(snap);
  const out = new Set<number>();
  for (const id of ciIds) {
    for (const ds of snap.datasets.filter((d) => d.ciId === id)) {
      const latest = resolveRevisionSync(lookup, ds.id, { kind: 'latest' }).revision;
      const pending = resolveRevisionSync(lookup, ds.id, { kind: 'pending' }).revision;
      if ((latest?.id ?? null) !== (pending?.id ?? null)) out.add(id);
    }
  }
  return out;
}

export function docsFor(snap: PlmSnapshot, ctx: ResolutionContext, ciId: number): DocRef[] {
  const lookup = lookupOf(snap);
  const ds = lookup.getDataset(ciId, 'DO');
  if (!ds) return [];
  const { revision } = resolveRevisionSync(lookup, ds.id, ctx);
  const ids = (revision?.payload as DocLinkPayload | undefined)?.docIds ?? [];
  const { closedCnIds } = closedCnIdsForContext(snap.cns, ctx);
  if (closedCnIds.size === 0) return [];
  const revsByDoc = new Map<number, DocRevision[]>();
  for (const r of snap.docRevisions) {
    const list = revsByDoc.get(r.docId) ?? [];
    list.push(r);
    revsByDoc.set(r.docId, list);
  }
  const docById = new Map(snap.docs.map((d) => [d.id, d]));
  const out: DocRef[] = [];
  for (const id of ids) {
    const summary = docById.get(id);
    if (!summary) continue;
    const eligible = (revsByDoc.get(id) ?? [])
      .filter((r) => closedCnIds.has(r.cnId))
      .sort((a, b) => a.updated.localeCompare(b.updated) || a.id - b.id);
    const docRev = eligible[eligible.length - 1];
    if (!docRev) continue;
    out.push({ id: summary.id, name: summary.docNumber, kind: summary.kind, rev: docRev.rev, status: docRev.status, size: docRev.size, updated: docRev.updated });
  }
  return out;
}

export interface RevisionHistoryRow {
  rev: string;
  status: string;
  cnNumber: string;
  date: string;
}

export function revisionHistory(snap: PlmSnapshot, ctx: ResolutionContext, ciId: number): RevisionHistoryRow[] {
  const lookup = lookupOf(snap);
  const ds = lookup.getDataset(ciId, 'MD');
  if (!ds) return [];
  const cnById = new Map(snap.cns.map((c) => [c.id, c]));
  const { closedCnIds } = closedCnIdsForContext(snap.cns, ctx);
  return (lookup.getRevisions(ds.id) ?? [])
    .filter((r) => closedCnIds.has(r.cnId))
    .sort((a, b) => b.effectivityFrom - a.effectivityFrom || b.id - a.id)
    .map((r) => {
      const md = r.payload as MdPayload;
      const cn = cnById.get(r.cnId);
      return { rev: r.rev, status: md.status, cnNumber: cn?.number ?? '—', date: cn?.date ?? '—' };
    });
}

export interface CnDetail {
  cn: Cn;
  items: CiMeta[];
  functions: CiMeta[];
  docs: DocRef[];
}

export function cnDetail(snap: PlmSnapshot, cn: Cn): CnDetail {
  const revById = new Map(snap.revisions.map((r) => [r.id, r]));
  const datasetById = new Map(snap.datasets.map((d) => [d.id, d]));
  const items: CiMeta[] = [];
  const functions: CiMeta[] = [];
  const seen = new Set<number>();
  for (const revId of cn.affectedRevisions) {
    const rev = revById.get(revId);
    const ds = rev ? datasetById.get(rev.datasetId) : undefined;
    if (!ds || seen.has(ds.ciId)) continue;
    seen.add(ds.ciId);
    const { md, rev: r } = mdAt(snap, { kind: 'pending' }, ds.ciId);
    if (!md) continue;
    const meta: CiMeta = { id: ds.ciId, number: md.number, name: md.name, rev: r ?? '—', status: md.status, md };
    if (md.category === 'Function') functions.push(meta);
    else items.push(meta);
  }
  const docRevById = new Map(snap.docRevisions.map((r) => [r.id, r]));
  const docById = new Map(snap.docs.map((d) => [d.id, d]));
  const docs: DocRef[] = [];
  for (const drId of cn.affectedDocs) {
    const dr = docRevById.get(drId);
    const doc = dr ? docById.get(dr.docId) : undefined;
    if (doc && dr) {
      docs.push({ id: doc.id, name: doc.docNumber, kind: doc.kind, rev: dr.rev, status: dr.status, size: dr.size, updated: dr.updated });
    }
  }
  return { cn, items, functions, docs };
}

export function coverageOfLogical(rows: MappingRow[] | undefined, logicalId: number): Coverage {
  const rs = (rows ?? []).filter((r) => r.functionalId === logicalId);
  if (rs.length === 0) return 'none';
  return rs.some((r) => r.kind === 'implements') ? 'covered' : 'partial';
}

export function coverageOfPhysical(rows: MappingRow[] | undefined, physicalId: number): Coverage {
  return (rows ?? []).some((r) => r.physicalId === physicalId) ? 'covered' : 'none';
}

const BE_BM_BS_BF: DatasetType[] = ['BE', 'BM', 'BS', 'BF'];

/** The system owning this CI: the CI itself if a system, else any tree below a system containing it. */
export function findOwningSystemId(
  snap: PlmSnapshot,
  ctx: ResolutionContext,
  systemIds: number[],
  ciId: number,
): number | null {
  if (systemIds.includes(ciId)) return ciId;
  const lookup = lookupOf(snap);
  for (const systemId of systemIds) {
    for (const type of BE_BM_BS_BF) {
      if (!lookup.getDataset(systemId, type)) continue;
      const tree = resolveTreeSync(lookup, systemId, type, ctx);
      if (treeContains(tree, ciId)) return systemId;
    }
  }
  return null;
}

function treeContains(node: { ciId: number; children: unknown[] }, ciId: number): boolean {
  if (node.ciId === ciId) return true;
  return (node.children as { ciId: number; children: unknown[] }[]).some((child) =>
    treeContains(child, ciId));
}
