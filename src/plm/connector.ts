// Data access interface. The mock connector implements this with hardcoded seeded data;
// a future database connector will implement the same interface against Supabase.
import type {
  CiShell,
  Cn,
  Dataset,
  DatasetRevision,
  DatasetType,
  Doc,
  DocRevision,
  DocSummary,
  ResolutionContext,
} from './types';
import type { ResolvedTree } from './resolver';

export interface SystemSummary {
  ci: CiShell;
  name: string;
  number: string;
  category: string;
  rev: string;
  status: string;
}

export interface CiBundle {
  ci: CiShell;
  datasets: Dataset[];
  revisionsByDataset: Record<number, DatasetRevision[]>;
}

/** Everything the resolver needs for one render pass — served in bulk by the connector. */
export interface PlmSnapshot {
  datasets: Dataset[];
  revisions: DatasetRevision[];
  cns: Cn[];
  docs: DocSummary[];
  docRevisions: DocRevision[];
}

export interface PlmConnector {
  listSystems(ctx: ResolutionContext): Promise<SystemSummary[]>;
  /** Bulk fetch of all structural data: one round trip, then all resolution is sync/local. */
  getSnapshot(): Promise<PlmSnapshot>;
  getCiBundle(id: number): Promise<CiBundle | null>;
  getDataset(ciId: number, type: DatasetType): Promise<Dataset | null>;
  getRevisions(datasetId: number): Promise<DatasetRevision[]>;
  resolveTree(ciId: number, datasetType: DatasetType, ctx: ResolutionContext): Promise<ResolvedTree>;
  listCns(): Promise<Cn[]>;
  getCn(id: number): Promise<Cn | null>;
  listDocs(): Promise<DocSummary[]>;
  getDoc(id: number): Promise<Doc | null>;
  getDocRevision(docId: number, ctx: ResolutionContext): Promise<DocRevision | null>;
}
