// Resolution and traversal logic over the PLM data model.
// A sync core operates on plain lookup functions; async connector wrappers build on it.
import type {
  BomPayload,
  BomLine,
  Dataset,
  DatasetRevision,
  DatasetType,
  MappingPayload,
  ResolutionContext,
} from './types';

export interface BomNode {
  line: BomLine;
  ciId: number;
  children: BomNode[];
}

export interface ResolvedTree {
  ciId: number;
  datasetType: DatasetType;
  rev: string | null;
  cnId: number | null;
  children: BomNode[];
  errors?: { ciId: number; datasetType: DatasetType; message: string }[];
}

export interface SyncLookup {
  getDataset(ciId: number, type: DatasetType): Dataset | null;
  getRevisions(datasetId: number): DatasetRevision[];
  listCns(): { id: number; status: string; date: string }[];
}

export function cnIsClosed(status: string): boolean {
  return status === 'Closed' || status === 'Implemented';
}

/** Pick the newest eligible revision (later revisions supersede earlier once their CN closes). */
export function pickRevision(
  revisions: DatasetRevision[],
  closedCnIds: Set<number>,
): DatasetRevision | null {
  const eligible = revisions.filter((r) => closedCnIds.has(r.cnId));
  if (eligible.length === 0) return null;
  eligible.sort((a, b) => a.effectivityFrom - b.effectivityFrom || a.id - b.id);
  return eligible[eligible.length - 1];
}

/**
 * Pick the revision effective at a sequence number. Overlapping ranges are a data error
 * and are reported instead of resolved arbitrarily.
 */
export function pickRevisionAtSeq(
  revisions: DatasetRevision[],
  closedCnIds: Set<number>,
  seq: number,
): { revision: DatasetRevision | null; error?: string } {
  const matches = revisions
    .filter((r) => closedCnIds.has(r.cnId))
    .filter((r) => seq >= r.effectivityFrom && (r.effectivityTo === null || seq <= r.effectivityTo));
  if (matches.length === 0) return { revision: null };
  if (matches.length > 1) {
    return { revision: null, error: `Overlapping effectivity ranges at sequence ${seq}` };
  }
  return { revision: matches[0] };
}

/** Compute the set of CN ids that define a configuration context. */
export function closedCnIdsForContext(
  allCns: { id: number; status: string; date: string }[],
  ctx: ResolutionContext,
): { closedCnIds: Set<number>; error?: string } {
  switch (ctx.kind) {
    case 'latest':
      return { closedCnIds: new Set(allCns.filter((c) => cnIsClosed(c.status)).map((c) => c.id)) };
    case 'pending':
      // every CN counts as eligible; pending revisions simply join the pool
      return { closedCnIds: new Set(allCns.map((c) => c.id)) };
    case 'atCn': {
      const anchor = allCns.find((c) => c.id === ctx.cnId);
      if (!anchor || !cnIsClosed(anchor.status)) {
        return { closedCnIds: new Set(), error: 'Anchor CN is not closed' };
      }
      const ids = allCns
        .filter(
          (c) =>
            cnIsClosed(c.status) &&
            (c.date < anchor.date || (c.date === anchor.date && c.id <= anchor.id)),
        )
        .map((c) => c.id);
      return { closedCnIds: new Set(ids) };
    }
    case 'atSeq':
      return { closedCnIds: new Set(allCns.filter((c) => cnIsClosed(c.status)).map((c) => c.id)) };
  }
}

// ---------------- sync core ----------------

export function resolveRevisionSync(
  lookup: SyncLookup,
  datasetId: number,
  ctx: ResolutionContext,
): { revision: DatasetRevision | null; error?: string } {
  const revisions = lookup.getRevisions(datasetId);
  const { closedCnIds, error } = closedCnIdsForContext(lookup.listCns(), ctx);
  if (error) return { revision: null, error };
  if (ctx.kind === 'atSeq') return pickRevisionAtSeq(revisions, closedCnIds, ctx.seq);
  return { revision: pickRevision(revisions, closedCnIds) };
}

export interface ResolvedBomLevel {
  lines: BomLine[];
  rev: string | null;
  cnId: number | null;
  error?: string;
}

export function resolveBomLevelSync(
  lookup: SyncLookup,
  dataset: Dataset,
  ctx: ResolutionContext,
): ResolvedBomLevel {
  const { revision, error } = resolveRevisionSync(lookup, dataset.id, ctx);
  if (error) return { lines: [], rev: null, cnId: null, error };
  if (!revision) return { lines: [], rev: null, cnId: null };
  return { lines: revision.payload as BomPayload, rev: revision.rev, cnId: revision.cnId };
}

export function resolveTreeSync(
  lookup: SyncLookup,
  rootCiId: number,
  datasetType: DatasetType,
  ctx: ResolutionContext,
): ResolvedTree {
  const dataset = lookup.getDataset(rootCiId, datasetType);
  if (!dataset) return { ciId: rootCiId, datasetType, rev: null, cnId: null, children: [] };
  const errors: { ciId: number; datasetType: DatasetType; message: string }[] = [];
  const level = resolveBomLevelSync(lookup, dataset, ctx);
  if (level.error) errors.push({ ciId: rootCiId, datasetType, message: level.error });
  const children = expandChildrenSync(
    lookup,
    level.lines,
    datasetType,
    ctx,
    new Set([rootCiId]),
    errors,
  );
  const tree: ResolvedTree = { ciId: rootCiId, datasetType, rev: level.rev, cnId: level.cnId, children };
  if (errors.length) tree.errors = errors;
  return tree;
}

function expandChildrenSync(
  lookup: SyncLookup,
  lines: BomLine[],
  datasetType: DatasetType,
  ctx: ResolutionContext,
  seen: Set<number>,
  errors: { ciId: number; datasetType: DatasetType; message: string }[],
): BomNode[] {
  const out: BomNode[] = [];
  for (const line of lines) {
    if (seen.has(line.ciId)) continue; // cycle guard
    const childDataset = lookup.getDataset(line.ciId, datasetType);
    if (!childDataset) {
      out.push({ line, ciId: line.ciId, children: [] });
      continue;
    }
    const nextSeen = new Set(seen);
    nextSeen.add(line.ciId);
    const level = resolveBomLevelSync(lookup, childDataset, ctx);
    if (level.error) errors.push({ ciId: line.ciId, datasetType, message: level.error });
    out.push({
      line,
      ciId: line.ciId,
      children: expandChildrenSync(lookup, level.lines, datasetType, ctx, nextSeen, errors),
    });
  }
  return out;
}

export function resolveMappingSync(
  lookup: SyncLookup,
  systemCiId: number,
  ctx: ResolutionContext,
): { rows: MappingPayload; rev: string | null; error?: string } {
  const dataset = lookup.getDataset(systemCiId, 'MR');
  if (!dataset) return { rows: [], rev: null };
  const { revision, error } = resolveRevisionSync(lookup, dataset.id, ctx);
  if (error) return { rows: [], rev: null, error };
  if (!revision) return { rows: [], rev: null };
  return { rows: revision.payload as MappingPayload, rev: revision.rev };
}

/** Flatten a resolved tree into ordered rows with depth (root excluded, depth starts at 1). */
export function flattenTree(tree: ResolvedTree): { node: BomNode; depth: number }[] {
  const out: { node: BomNode; depth: number }[] = [];
  const walk = (children: BomNode[], depth: number) => {
    for (const child of children) {
      out.push({ node: child, depth });
      if (child.children.length) walk(child.children, depth + 1);
    }
  };
  walk(tree.children, 1);
  return out;
}
