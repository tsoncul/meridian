// Database connector: implements the PlmConnector interface against Supabase.
// Reads the whole (small, demo-sized) dataset in one bulk fetch, then all
// resolution runs locally through the sync resolver — same as the mock did.
import { supabase } from './supabaseClient';
import type {
  Approval,
  CiShell,
  Cn,
  Dataset,
  DatasetRevision,
  DatasetType,
  Doc,
  DocRevision,
  DocSummary,
  MdPayload,
  ResolutionContext,
} from './types';
import type { PlmConnector, PlmSnapshot, SystemSummary, CiBundle } from './connector';
import { closedCnIdsForContext, cnIsClosed, pickRevision, resolveTreeSync } from './resolver';
import type { ResolvedTree, SyncLookup } from './resolver';

interface CiRow {
  id: number;
  ci_type: CiShell['ciType'];
  created_by_cn: number | null;
}

interface DatasetRow {
  id: number;
  ci_id: number;
  dataset_type: DatasetType;
  created_by_cn: number | null;
}

interface DatasetRevisionRow {
  id: number;
  dataset_id: number;
  rev: string;
  cn_id: number;
  effectivity_from: number;
  effectivity_to: number | null;
  payload: unknown;
}

interface CnRow {
  id: number;
  number: string;
  title: string;
  cn_type: Cn['cnType'];
  status: Cn['status'];
  priority: Cn['priority'];
  raised_by: string;
  date: string;
  reason: string;
  affected_revisions: number[];
  affected_docs: number[];
  approvals: Approval[];
}

interface DocRow {
  id: number;
  doc_number: string;
  kind: Doc['kind'];
  created_by_cn: number | null;
}

interface DocRevisionRow {
  id: number;
  doc_id: number;
  rev: string;
  cn_id: number;
  status: DocRevision['status'];
  size: string;
  updated: string;
}

interface Raw {
  cis: CiRow[];
  datasets: DatasetRow[];  revisions: DatasetRevisionRow[];
  cns: CnRow[];
  docs: DocRow[];
  docRevisions: DocRevisionRow[];
}

async function fetchAll(): Promise<Raw> {
  const [cis, datasets, revisions, cns, docs, docRevisions] = await Promise.all([
    supabase.from('ci').select('*'),
    supabase.from('dataset').select('*'),
    supabase.from('dataset_revision').select('*'),
    supabase.from('cn').select('*'),
    supabase.from('doc').select('*'),
    supabase.from('doc_revision').select('*'),
  ]);
  for (const [name, res] of [
    ['ci', cis], ['dataset', datasets], ['dataset_revision', revisions],
    ['cn', cns], ['doc', docs], ['doc_revision', docRevisions],
  ] as const) {
    if (res.error) throw new Error(`Failed to load ${name}: ${res.error.message}`);
  }
  return {
    cis: cis.data as CiRow[],
    datasets: datasets.data as DatasetRow[],
    revisions: revisions.data as DatasetRevisionRow[],
    cns: cns.data as CnRow[],
    docs: docs.data as DocRow[],
    docRevisions: docRevisions.data as DocRevisionRow[],
  };
}

const toCi = (r: CiRow): CiShell => ({ id: r.id, ciType: r.ci_type, createdByCn: r.created_by_cn });
const toDataset = (r: DatasetRow): Dataset => ({ id: r.id, ciId: r.ci_id, datasetType: r.dataset_type, createdByCn: r.created_by_cn });
const toRevision = (r: DatasetRevisionRow): DatasetRevision => ({
  id: r.id, datasetId: r.dataset_id, rev: r.rev, cnId: r.cn_id,
  effectivityFrom: r.effectivity_from, effectivityTo: r.effectivity_to, payload: r.payload as DatasetRevision['payload'],
});
const toCn = (r: CnRow): Cn => ({
  id: r.id, number: r.number, title: r.title, cnType: r.cn_type, status: r.status,
  priority: r.priority, raisedBy: r.raised_by, date: r.date, reason: r.reason,
  affectedRevisions: r.affected_revisions, affectedDocs: r.affected_docs, approvals: r.approvals,
});
const toDoc = (r: DocRow): Doc => ({ id: r.id, docNumber: r.doc_number, kind: r.kind, createdByCn: r.created_by_cn });
const toDocRevision = (r: DocRevisionRow): DocRevision => ({
  id: r.id, docId: r.doc_id, rev: r.rev, cnId: r.cn_id, status: r.status, size: r.size, updated: r.updated,
});

/** Newest eligible doc revision: latest update date, ties broken by id. */
function pickDocRevision(revs: DocRevision[], closedCnIds: Set<number>): DocRevision | null {
  const eligible = revs.filter((r) => closedCnIds.has(r.cnId));
  if (eligible.length === 0) return null;
  const sorted = [...eligible].sort((a, b) => a.updated.localeCompare(b.updated) || a.id - b.id);
  return sorted[sorted.length - 1];
}

// Read-only demo data: one shared bulk fetch, reused across views.
interface DbSnapshot extends PlmSnapshot {
  cis: CiShell[];
}

let cached: Promise<DbSnapshot> | null = null;

function snapshot(): Promise<DbSnapshot> {
  if (!cached) {
    cached = fetchAll().then((raw): DbSnapshot => {
      const cns = raw.cns.map(toCn);
      const docRevisions = raw.docRevisions.map(toDocRevision);
      const closed = new Set(cns.filter((c) => cnIsClosed(c.status)).map((c) => c.id));
      const revsByDoc = new Map<number, DocRevision[]>();
      for (const dr of docRevisions) {
        const list = revsByDoc.get(dr.docId) ?? [];
        list.push(dr);
        revsByDoc.set(dr.docId, list);
      }
      const docs: DocSummary[] = raw.docs.map((d) => {
        const latest = pickDocRevision(revsByDoc.get(d.id) ?? [], closed);
        return {
          ...toDoc(d),
          rev: latest?.rev ?? '-',
          status: latest?.status ?? 'Draft',
          size: latest?.size ?? '—',
          updated: latest?.updated ?? '—',
        };
      });
      return {
        cis: raw.cis.map(toCi),
        datasets: raw.datasets.map(toDataset),
        revisions: raw.revisions.map(toRevision),
        cns,
        docs,
        docRevisions,
      };
    }).catch((err) => {
      cached = null;
      throw err;
    });
  }
  return cached;
}

/** Drop the shared snapshot so the next read refetches from the database. */
export function clearPlmCache(): void {
  cached = null;
}

function lookupOf(snap: PlmSnapshot): SyncLookup {
  const datasetIndex = new Map(snap.datasets.map((d) => [`${d.ciId}:${d.datasetType}`, d] as const));
  const revs = new Map<number, DatasetRevision[]>();
  for (const r of snap.revisions) {
    const list = revs.get(r.datasetId) ?? [];
    list.push(r);
    revs.set(r.datasetId, list);
  }
  return {
    getDataset: (ciId, type) => datasetIndex.get(`${ciId}:${type}`) ?? null,
    getRevisions: (id) => revs.get(id) ?? [],
    listCns: () => snap.cns,
  };
}

function resolveDocRevision(snap: PlmSnapshot, docId: number, ctx: ResolutionContext): DocRevision | null {
  const list = snap.docRevisions.filter((r) => r.docId === docId);
  const { closedCnIds, error } = closedCnIdsForContext(snap.cns, ctx);
  if (error) return null;
  // doc_revision has no sequence effectivity columns; atSeq resolves documents
  // by closed baseline CNs instead.
  return pickDocRevision(list, closedCnIds);
}

export const dbConnector: PlmConnector = {
  async listSystems(ctx): Promise<SystemSummary[]> {
    const snap = await snapshot();
    const { closedCnIds } = closedCnIdsForContext(snap.cns, ctx);
    const lookup = lookupOf(snap);
    const mdByCi = new Map(
      snap.datasets.filter((d) => d.datasetType === 'MD').map((d) => [d.ciId, d] as const),
    );
    return snap.cis
      .filter((c) => c.ciType === 'system')
      .map((sys) => {
        const mdDs = mdByCi.get(sys.id);
        const rev = mdDs ? pickRevision(lookup.getRevisions(mdDs.id), closedCnIds) : null;
        const payload = rev?.payload as MdPayload | undefined;
        return {
          ci: sys,
          name: payload?.name ?? `CI ${sys.id}`,
          number: `SYS-${sys.id}`,
          category: payload?.category ?? '—',
          rev: rev?.rev ?? '-',
          status: payload?.status ?? 'Draft',
        };
      });
  },

  async getCiBundle(id): Promise<CiBundle | null> {
    const snap = await snapshot();
    const ci = snap.cis.find((c) => c.id === id);
    if (!ci) return null;
    const datasets = snap.datasets.filter((d) => d.ciId === id);
    const revisionsByDataset: Record<number, DatasetRevision[]> = {};
    for (const d of datasets) {
      revisionsByDataset[d.id] = snap.revisions.filter((r) => r.datasetId === d.id);
    }
    return { ci, datasets, revisionsByDataset };
  },

  async getDataset(ciId, type): Promise<Dataset | null> {
    const snap = await snapshot();
    return lookupOf(snap).getDataset(ciId, type);
  },

  async getRevisions(datasetId): Promise<DatasetRevision[]> {
    const snap = await snapshot();
    return lookupOf(snap).getRevisions(datasetId);
  },

  async resolveTree(ciId, datasetType, ctx): Promise<ResolvedTree> {
    const snap = await snapshot();
    return resolveTreeSync(lookupOf(snap), ciId, datasetType, ctx);
  },

  async getSnapshot(): Promise<PlmSnapshot> {
    const { cis: _cis, ...rest } = await snapshot();
    return rest;
  },

  async listCns(): Promise<Cn[]> {
    return (await snapshot()).cns;
  },

  async getCn(id): Promise<Cn | null> {
    return (await snapshot()).cns.find((c) => c.id === id) ?? null;
  },

  async listDocs(): Promise<DocSummary[]> {
    return (await snapshot()).docs;
  },

  async getDoc(id): Promise<Doc | null> {
    const snap = await snapshot();
    const summary = snap.docs.find((d) => d.id === id);
    if (!summary) return null;
    const { rev: _rev, status: _status, size: _size, updated: _updated, ...doc } = summary;
    return doc;
  },

  async getDocRevision(docId, ctx): Promise<DocRevision | null> {
    const snap = await snapshot();
    return resolveDocRevision(snap, docId, ctx);
  },
};
