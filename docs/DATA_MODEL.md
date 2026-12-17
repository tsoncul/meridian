# Meridian PLM — Data Model Design

Status: Approved design (mockup phase). This document is the authoritative description of the
CI / dataset / change-notification data model and its planned database realization.
The business processes these structures support are described in
[BUSINESS_FLOWS.md](BUSINESS_FLOWS.md).

## 1. Core principles

1. **Configuration Items are shells.** A CI carries almost no data of its own: a type and a
   5-digit random identifier. Everything else (names, attributes, requirements, documents,
   lifecycle) lives in *datasets* owned by the CI.
2. **Datasets are the change-controlled artifacts.** A dataset has a two-letter type code and a
   list of revisions. Every revision — including the initial one — is brought into effect by a
   Change Notification (CN). Datasets are never edited in place; a change creates a new revision
   via a CN.
3. **Every past revision is kept.** Any historical configuration ("as-designed at the time of CN
   X") must be reconstructible. Nothing is deleted or overwritten.
4. **BOMs are datasets, not trees.** A BOM revision stores only the direct children of its owner
   CI. Deeper levels live in the same-coded BOM dataset of each child CI. Trees are assembled by
   recursive traversal at display/report time.
5. **Effectivity is sequence-based** (frame number, serial number…), not date-based.

## 2. Entities

### 2.1 Configuration Item (`ci`)

| column | type | notes |
|---|---|---|
| `id` | integer | 5-digit random identifier, primary key, unique across all CIs |
| `ci_type` | enum | `system` \| `physical` \| `functional` |
| `created_by_cn` | integer → cn.id | the CN that created the shell (nullable for seeds) |
| `created_at` | timestamptz | |

No name, no revision, no status on the shell. All of that is dataset data.

### 2.2 Dataset (`dataset`)

| column | type | notes |
|---|---|---|
| `id` | integer | primary key |
| `ci_id` | integer → ci.id | owner CI |
| `dataset_type` | char(2) | see §2.3 |
| `created_by_cn` | integer → cn.id | CN that created the dataset |
| `created_at` | timestamptz | |

Unique constraint: `(ci_id, dataset_type)` — one dataset of each type per CI.

### 2.3 Dataset type codes (`char(2)`)

| code | meaning | payload shape |
|---|---|---|
| `MD` | Metadata | name, category, lifecycle status, description, requirement key/values |
| `PR` | Properties (physical CIs) | pre-configured field values, see §2.5a |
| `BE` | As-designed BOM (EBOM) | single-level child list |
| `BM` | As-planned BOM (MBOM) | single-level child list |
| `BS` | As-serviced BOM (SBOM) | single-level child list |
| `BF` | Functional architecture | single-level function list |
| `MR` | Mapping register (functional ↔ physical realization) | mapping rows |
| `DO` | Document link set | document references |

All codes starting with `B` are BOMs. There is no separate subtype field — the code *is* the
type/subtype combination.

### 2.4 Dataset revision (`dataset_revision`)

| column | type | notes |
|---|---|---|
| `id` | integer | primary key |
| `dataset_id` | integer → dataset.id | |
| `rev` | text | revision letter `A`, `B`, … per dataset |
| `cn_id` | integer → cn.id | **NOT NULL** — every revision, incl. the first, comes from a CN |
| `effectivity_from` | integer | first sequence (frame/serial) this revision is effective for |
| `effectivity_to` | integer \| null | null = open-ended ("current") |
| `payload` | jsonb | type-dependent content, see §2.5 |
| `created_at` | timestamptz | |

Unique constraint: `(dataset_id, rev)`. Revisions are immutable once their CN is closed.

### 2.5 Payload shapes (jsonb, per type)

// MD
{ name: string; category: string; status: LifecycleStatus;
  description?: string;
  requirements?: { label: string; value: string }[];   // functional CIs
  // Note: physical-CI attributes were moved out of MD into PR datasets.
}

// PR (Properties)
type PrPayload = { values: Record<string, string> };  // keys from the property catalog

// BE / BM / BS / BF  (single level only)
type BomLine = { ci_id: number; qty: number; ref_des?: string };

// MR
type MappingRow = { functional_id: number; physical_id: number;
                    kind: 'implements' | 'partial' | 'shared'; note?: string };

// DO
type DocLink = { doc_id: number };   // documents are their own versioned artifact
```

### 2.5a Property catalog (app config, not schema)

The set of Properties fields, their categories and display types are baked into the app in
`src/config/datasets.ts` (`PROPERTY_CATALOG`) and are planned to become globally configurable.
A `PR` payload stores only values keyed by field key; fields with no value are simply not
shown. A CI without a `PR` dataset renders an empty Properties pane.

The same config file maps every dataset type to its presentation (label, render kind,
document behavior) — the Datasets panel renders per that registry, not per hardcoded views.

### 2.6 Document (`doc`, `doc_revision`)

Documents are versioned artifacts in their own right (their revisions also come via CNs).

| column | type | notes |
|---|---|---|
| `id` | integer | primary key |
| `doc_number` | text | display number (e.g. `HX-Drive-Assembly-DWG`) |
| `kind` | enum | `pdf` \| `cad` \| `image` \| `sheet` \| `spec` \| `code` |
| `created_by_cn` | integer → cn.id | |

`doc_revision` carries `rev`, `cn_id`, `status`, `size`, `updated` (jsonb payload may carry
more). Datasets reference documents by `doc_id` in their `DO` payload; the document lists shown
on CI pages are derived from the effective `DO` dataset, not stored on the CI.

### 2.7 Change Notification (`cn`)

The workflow object. Closing a CN is what promotes its revisions into the baseline.

| column | type | notes |
|---|---|---|
| `id` | integer | primary key, display number separate |
| `number` | text | display id (ECR-0042…) |
| `title` | text | |
| `cn_type` | enum | `ECR` \| `ECO` \| `Deviation` |
| `status` | enum | `Draft` \| `In Review` \| `Closed` \| `Implemented` |
| `priority` | enum | `Low` \| `Medium` \| `High` \| `Critical` |
| `raised_by`, `date`, `reason` | | |
| `affected_revisions` | integer[] → dataset_revision.id | revisions this CN brings into effect |
| `affected_docs` | integer[] → doc_revision.id | |
| `approvals` | jsonb | `{ name, role, state: Approved \| Pending \| Rejected }[]` |

Status mapping from the old model: old `Approved` ≙ new `Closed` (a closed CN's revisions are
in the baseline); old `Implemented` ≙ new `Implemented`; `Draft`/`In Review` keep their meaning
(→ pending, not in baseline).

## 3. Resolution semantics

A **context** is one of:

| context | picks revisions from |
|---|---|
| `latest` | CNs with status `Closed` or `Implemented` — newest revision per dataset |
| `pending` | baseline **plus** revisions from `Draft`/`In Review` CNs |
| `at(cn)` | as-designed at the time CN X was closed: only revisions from CNs closed at or before X |
| `at(seq)` | revisions whose effectivity range contains sequence N |

Rules:

- Per dataset, the resolver returns the **newest applicable revision**.
- Overlapping effectivity ranges are a data error; the resolver reports them rather than picking
  arbitrarily.
- The baseline is defined as: for every dataset, the newest revision whose CN is closed.

## 4. BOM traversal

`resolveTree(systemCiId, bomCode, ctx)`:

1. Resolve the owner's `bomCode` dataset at `ctx` → revision payload (direct children).
2. For each child CI, recursively resolve its `bomCode` dataset.
3. Assemble display tree; cycles are guarded (a CI may not appear as its own descendant).
4. BOM lines carry no per-line CN data — revision-level granularity is the unit (per design
   decision; line-level provenance can be derived by diffing consecutive revisions).

Functional architecture traversal uses the same mechanism with code `BF`.

## 5. Data access: connector pattern

All reads go through a connector interface (mock now, database later):

```ts
interface PlmConnector {
  listSystems(ctx): Promise<SystemSummary[]>;
  getCi(id): Promise<CiShell>;
  getDataset(ciId, type): Promise<Dataset>;
  getRevisions(datasetId): Promise<Revision[]>;
  resolveRevision(datasetId, ctx): Promise<Revision | null>;
  resolveTree(ciId, bomCode, ctx): Promise<BomNode[]>;
  listCns(): Promise<Cn[]>;
  getCn(id): Promise<Cn>;
  listDocs(): Promise<DocSummary[]>;
  resolveDoc(docId, ctx): Promise<DocRevision>;
}
```

The mock connector returns seeded hardcoded data exactly in these shapes; the future database
connector implements the same interface against Supabase. Views depend only on the interface.

## 6. Seeded demo history (mock connector)

The two demo systems are re-expressed as shells + revision history:

- One **founding CN per system** (status Implemented) creates the system CI, its `MD`, `BE`,
  `BF`, `MR`, `DO` datasets and initial revisions.
- Follow-up CNs correspond to today's four change records (ECR-0042 upgrade, ECO-0041 crimp
  spec, ECR-0040 fixture, DEV-0038 paint deviation), creating later revisions where plausible
  (e.g. DEV-0038 produces `MD`/`DO` revision changes on the paint CI).
- Pending CNs (Draft/In Review) carry their revisions as *pending*, not in the baseline — the
  Coverage/System pages show the baseline; a pending overlay is available via `pending` context.

## 7. Compatibility with existing screens

- All screens keep their current layout; data is served through the resolver.
- System/BOM headers show rev/status from the effective `MD` revision.
- Changes list = CN list; CN detail shows affected dataset revisions and documents.
- Coverage is computed from the effective `MR` revision per system.
- Time-travel / pending views are new capabilities the UI can adopt incrementally.
