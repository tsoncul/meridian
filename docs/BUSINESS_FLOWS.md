# Meridian PLM — Business Flows

Status: Approved design (mockup phase). This document describes the business processes and
flows the app is built around, including the built-in dataset model they rely on.
The data structures themselves are specified in [DATA_MODEL.md](DATA_MODEL.md).

## 1. Guiding principles

1. **Configuration items are shells.** A CI (system, physical part, or logical function)
   carries no content of its own — everything it "is" lives in versioned datasets attached
   to it. This keeps the view layer free of assumptions about what a CI contains.
2. **Everything changes through a Change Notification.** No dataset or document revision
   exists outside a CN. Drafting, review, closure and implementation of CNs is the only
   route by which the product baseline moves.
3. **History is never lost.** Every revision of every dataset is kept; any past
   configuration can be reconstructed by resolution context.
4. **Functional intent and physical realization are separate.** Logical CIs describe what
   the product must do; physical CIs describe what it is made of. The mapping register
   relates the two, and coverage analysis exposes gaps in both directions.

## 2. Built-in dataset types

Every CI can own one dataset of each built-in type. The type code defines the payload shape
and how the UI presents it (registry in `src/config/datasets.ts`; fields, categories and
data types are baked in for now and planned to become globally configurable).

| code | dataset | carried by | content |
|---|---|---|---|
| `MD` | Metadata | all CI types | name, number, category, lifecycle status, description; functional CIs additionally carry requirement key/values |
| `PR` | Properties | physical CIs | values for pre-configured fields (weight, cost, supplier, …) grouped by catalog categories (Mechanical, Electrical, Sourcing, Manufacturing, Compliance); only non-empty values are shown |
| `BE` | As-designed BOM (EBOM) | system / assembly CIs | single-level list of child CIs with quantity and reference designator |
| `BM` | As-planned BOM (MBOM) | system / assembly CIs | single-level list in manufacturing order (ref des doubles as operation number) |
| `BS` | As-serviced BOM (SBOM) | system / assembly CIs | single-level list of serviceable spares and kits |
| `BF` | Functional architecture | system CIs (and function groups) | single-level list of child logical CIs |
| `MR` | Mapping register | system CIs | versioned block of functional ↔ physical mapping rows (`implements` / `partial` / `shared`, with optional note) |
| `DO` | Document link set | any CI | references to versioned documents |

Two structural rules follow from this model:

- **BOMs are flat per CI.** A BOM revision stores only direct children; the full tree is
  assembled by recursion at display time. BOM datasets are never edited in place — a change
  creates a new revision through a CN.
- **Datasets exist per CI, not per view.** A physical CI view does not decide what data the
  CI has; it lists the datasets the CI actually owns and renders each per its registry
  definition.

## 3. Product structure flow (engineering bill of materials)

1. A **system CI** is created with its founding CN; its `MD`, `BE`, `BF`, `MR` and `DO`
   datasets enter the baseline when the CN closes.
2. The **EBOM** (`BE`) lists the direct physical children. Each child is itself a CI with
   its own `MD` (identity) and — for parts — `PR` (properties) and `DO` (documents).
3. Sub-assemblies own their own `BE`, so the full product tree emerges by recursion:
   System → assembly → sub-assembly → part. Trees are cycle-guarded.
4. The **Product Tree page** shows this tree (or a flat table) per BOM kind, with lifecycle
   status, revision chips, and a coverage dot per line indicating whether the physical item
   realizes at least one logical CI.
5. Selecting a line navigates to the **Physical CI page** (see §5).

## 4. Functional analysis flow (logical ↔ physical)

1. The **functional architecture** (`BF`) breaks the system's required behavior into
   hierarchical logical CIs ("Provide motive power" → "Drive the rear wheel" → …). Each
   logical CI's `MD` carries a description and measurable **requirements**.
2. The **mapping register** (`MR`) is one versioned dataset per system. Each row states that
   a physical CI `implements` / partially implements (`partial`) / `shares` in a logical CI,
   optionally with a rationale note. The register changes as one block per revision.
3. The **Coverage page** renders the matrix (logical rows × physical columns) and computes
   two gap lists:
   - *Uncovered logical CIs* — a required function with no physical realization.
   - *Orphan physical CIs* — a part that implements no function (candidates for removal or
     for mapping).
4. The **Logical CI page** shows requirements plus the "Realized By" list; the **Physical CI
   page** shows the inverse: "Links to Functional Architecture", the functional CIs this
   part implements, sourced from the same register.

## 5. Physical CI inspection flow

The Physical CI page is deliberately opinion-free — it presents what the data says the CI
has, nothing more:

1. **Top pane** — identity only: element name, CI number, CI id, and the metadata revision
   chip.
2. **Properties pane** (small, left) — the `PR` dataset rendered through the baked-in
   catalog: only fields with values, grouped by category. Missing dataset → empty pane.
3. **Links to Functional Architecture** (below Properties) — rows from the system's `MR`
   register pointing at this physical CI; each links to the logical CI page.
4. **Datasets pane** (large, right) — a selector listing every dataset the CI actually owns
   with its resolved revision letter; the content area renders the selected dataset per its
   registry kind:
   - `MD` → status, description, requirements, revision history rows
   - `PR` → pointer to the Properties pane
   - `BE`/`BM`/`BS`/`BF` → single-level line table (no deep traversal), rows navigate
   - `MR` → mapping rows
   - `DO` → document table with preview; document-bearing datasets also surface their
     attached documents at the bottom of the panel.

## 6. Change management flow (CM2)

1. **Raise.** A change starts as a CN (`ECR` request, `ECO` order, or `Deviation`) in
   `Draft`, with title, reason, priority and raiser.
2. **Review.** Status moves to `In Review`. Approvers (name + role) record `Approved` /
   `Pending` / `Rejected`; the change board count is surfaced in the sidebar and top bar.
3. **Author revisions meanwhile.** While a CN is open, engineers create *new revisions* of
   the affected datasets and documents. These revisions belong to the CN and are **pending**:
   they are invisible in the baseline (`latest` context) but visible in the `pending`
   context.
4. **Close.** When the CN is `Closed` its revisions enter the baseline — this is the exact
   moment the product configuration changes. Implementation (`Implemented`) tracks
   physical execution afterwards.
5. **Change detail.** The Change page shows the stage progression, reason, approvals, and
   the affected dataset revisions grouped into affected physical CIs, affected logical CIs
   and affected documents — each linking back into the structure views.

Effectivity is **sequence-based** (frame/serial number), so a revision can be baseline
current while a different revision is effective for a specific production sequence.

## 7. Resolution contexts (how the flows read data)

| context | used by | picks |
|---|---|---|
| `latest` | all structure/CI/coverage pages | newest revision per dataset from closed/implemented CNs — the baseline |
| `pending` | change authoring previews | baseline + revisions of open CNs |
| `at(cn)` | time travel to a change point | revisions from CNs closed at or before the anchor CN |
| `at(seq)` | unit-level configuration | revisions effective at a given sequence number |

Per dataset the resolver always picks the newest applicable revision; overlapping
effectivity ranges are reported as a data error rather than silently resolved.

## 8. Navigation flow

- A **breadcrumb trail** above every view records the pages the user passed through, labeled
  with the item's name (system name, part name, change number + title). Any crumb is
  clickable to jump back; the trail after it is dropped. A Back control steps one page.
- **Left-pane navigation resets the trail** to two levels ("Systems > page"), so repeated
  section switching never grows the bar; in-page links extend it instead.
- The sidebar keeps a **system context** (currently selected system) that seeds the product
  tree, functional architecture and coverage entry points.

## 9. Documents flow

- Documents are versioned artifacts in their own right; their revisions also arrive via CNs.
- Which documents belong to a CI is data, not opinion: the CI's `DO` dataset (and any other
  dataset flagged as document-bearing in the registry) determines the list shown on the CI
  page.
- The **Document Vault** lists all documents with kind, revision, status, size and update
  date; previews are shown inline on CI and system pages.
