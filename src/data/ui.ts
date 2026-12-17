// UI-facing shared types. Pure view vocabulary — no data-source coupling.
// Derived from the PLM model by the adapter in src/plm/adapter.ts.

export type LifecycleStatus = 'Draft' | 'In Review' | 'Released' | 'Obsolete';

export type ChangeStatus = 'Draft' | 'In Review' | 'Closed' | 'Implemented';

export type BomKind = 'EBOM' | 'MBOM' | 'SBOM';

export type MappingKind = 'implements' | 'partial' | 'shared';

export type Coverage = 'covered' | 'partial' | 'none';

export type DocKind = 'pdf' | 'cad' | 'image' | 'sheet' | 'spec' | 'code';

export interface AttributeField {
  label: string;
  value: string;
}

export interface AttributeGroup {
  group: string;
  fields: AttributeField[];
}

export interface DocRef {
  id: number;
  name: string;
  kind: DocKind;
  rev: string;
  status: LifecycleStatus;
  size: string;
  updated: string;
}

export interface CiMeta {
  id: number;
  number: string;
  name: string;
  rev: string;
  status: LifecycleStatus;
  md: import('@/plm/types').MdPayload;
}

export interface TreeRow {
  ciId: number;
  depth: number;
  qty: number;
  refDes?: string;
  hasKids: boolean;
  parentId?: number;
}
