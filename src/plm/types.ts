// Core entity types for the dataset-centric PLM data model.
// See docs/DATA_MODEL.md for the authoritative design.

export type CiType = 'system' | 'physical' | 'functional';

export type DatasetType =
  | 'MD' // metadata
  | 'PR' // properties (pre-configured fields, see src/config/datasets.ts)
  | 'BE' // as-designed BOM (EBOM)
  | 'BM' // as-planned BOM (MBOM)
  | 'BS' // as-serviced BOM (SBOM)
  | 'BF' // functional architecture
  | 'MR' // mapping register
  | 'DO'; // document links

export type CnStatus = 'Draft' | 'In Review' | 'Closed' | 'Implemented';
export type CnType = 'ECR' | 'ECO' | 'Deviation';
export type CnPriority = 'Low' | 'Medium' | 'High' | 'Critical';
export type ApprovalState = 'Approved' | 'Pending' | 'Rejected';

export interface CiShell {
  id: number; // 5-digit random identifier
  ciType: CiType;
  createdByCn: number | null;
}

export interface Cn {
  id: number;
  number: string; // display id, e.g. ECR-0042
  title: string;
  cnType: CnType;
  status: CnStatus;
  priority: CnPriority;
  raisedBy: string;
  date: string;
  reason: string;
  affectedRevisions: number[]; // dataset revision ids
  affectedDocs: number[]; // doc revision ids
  approvals: { name: string; role: string; state: ApprovalState }[];
}

export interface Approval {
  name: string;
  role: string;
  state: ApprovalState;
}

// ---- Payloads ----

export interface MdPayload {
  number: string; // display number, e.g. HX-2010 — engineering data, belongs in MD
  name: string;
  category: string;
  status: LifecycleStatus;
  description?: string;
  requirements?: { label: string; value: string }[]; // functional CIs
  attributes?: { group: string; fields: { label: string; value: string }[] }[]; // physical CIs
}

export type LifecycleStatus = 'Draft' | 'In Review' | 'Released' | 'Obsolete';

export interface PrPayload {
  values: Record<string, string>; // keys from the property catalog
}

export interface BomLine {
  ciId: number;
  qty: number;
  refDes?: string;
}

export type BomPayload = BomLine[];
export type FunctionalPayload = BomLine[]; // BF: children are functional CIs

export interface MappingRow {
  functionalId: number;
  physicalId: number;
  kind: 'implements' | 'partial' | 'shared';
  note?: string;
}

export type MappingPayload = MappingRow[];

export interface DocLinkPayload {
  docIds: number[];
}

export type DatasetPayload = MdPayload | PrPayload | BomPayload | MappingPayload | DocLinkPayload;

// ---- Revision ----

export interface DatasetRevision<P = DatasetPayload> {
  id: number;
  datasetId: number;
  rev: string; // revision letter
  cnId: number;
  effectivityFrom: number;
  effectivityTo: number | null;
  payload: P;
}

export interface Dataset {
  id: number;
  ciId: number;
  datasetType: DatasetType;
  createdByCn: number | null;
}

// ---- Documents (versioned artifacts) ----

export type DocKind = 'pdf' | 'cad' | 'image' | 'sheet' | 'spec' | 'code';

export interface DocRevision {
  id: number;
  docId: number;
  rev: string;
  cnId: number;
  status: LifecycleStatus;
  size: string;
  updated: string;
}

export interface Doc {
  id: number;
  docNumber: string;
  kind: DocKind;
  createdByCn: number | null;
}

export interface DocSummary extends Doc {
  rev: string;
  status: LifecycleStatus;
  size: string;
  updated: string;
}

// ---- Resolution contexts ----

export type ResolutionContext =
  | { kind: 'latest' } // newest revisions from closed/implemented CNs (the baseline)
  | { kind: 'pending' } // baseline plus revisions from open CNs
  | { kind: 'atCn'; cnId: number } // as-designed when the given CN was closed
  | { kind: 'atSeq'; seq: number }; // revisions effective at sequence N
