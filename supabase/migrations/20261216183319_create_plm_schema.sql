-- # Create PLM schema (CI shells, datasets, revisions, change notifications, documents)
--
-- 1. Plain-English explanation
--    This app manages configuration items (CIs) for a PLM demo. A CI is a bare shell
--    (id + type). All real content lives in "datasets" owned by a CI; each dataset has
--    an immutable, letter-revisioned history where every revision is brought into effect
--    by a Change Notification (CN). Documents are versioned artifacts of their own.
--
-- 2. New tables
--    - ci: configuration item shells (id, ci_type, created_by_cn, created_at)
--    - dataset: one per 2-letter type per CI (ci_id, dataset_type, created_by_cn),
--      unique (ci_id, dataset_type)
--    - dataset_revision: immutable revisions (dataset_id, rev, cn_id NOT NULL,
--      effectivity_from, effectivity_to, payload jsonb), unique (dataset_id, rev)
--    - cn: change notifications (number, title, cn_type, status, priority, raised_by,
--      date, reason, affected_revisions int[], affected_docs int[], approvals jsonb)
--    - doc: document shells (doc_number, kind, created_by_cn)
--    - doc_revision: document revisions (doc_id, rev, cn_id, status, size, updated),
--      unique (doc_id, rev)
--
-- 3. Indexes on ci_id / dataset_id / cn_id / doc_id lookup paths.
--
-- 4. Security: RLS enabled on all six tables. Single-tenant, no-sign-in demo:
--    SELECT allowed to anon + authenticated (data is intentionally public/shared);
--    SELECT granted to anon, authenticated, service_role.

create table if not exists ci (
  id integer primary key,
  ci_type text not null check (ci_type in ('system', 'physical', 'functional')),
  created_by_cn integer,
  created_at timestamptz not null default now()
);

create table if not exists cn (
  id integer primary key,
  number text not null unique,
  title text not null,
  cn_type text not null check (cn_type in ('ECR', 'ECO', 'Deviation')),
  status text not null check (status in ('Draft', 'In Review', 'Closed', 'Implemented')),
  priority text not null check (priority in ('Low', 'Medium', 'High', 'Critical')),
  raised_by text not null,
  date date not null,
  reason text not null,
  affected_revisions integer[] not null default '{}',
  affected_docs integer[] not null default '{}',
  approvals jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists dataset (
  id integer generated always as identity primary key,
  ci_id integer not null references ci(id) on delete cascade,
  dataset_type char(2) not null,
  created_by_cn integer,
  created_at timestamptz not null default now(),
  unique (ci_id, dataset_type)
);

create table if not exists dataset_revision (
  id integer generated always as identity primary key,
  dataset_id integer not null references dataset(id) on delete cascade,
  rev text not null,
  cn_id integer not null references cn(id),
  effectivity_from integer not null,
  effectivity_to integer,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  unique (dataset_id, rev)
);

create table if not exists doc (
  id integer primary key,
  doc_number text not null,
  kind text not null check (kind in ('pdf', 'cad', 'image', 'sheet', 'spec', 'code')),
  created_by_cn integer,
  created_at timestamptz not null default now()
);

create table if not exists doc_revision (
  id integer generated always as identity primary key,
  doc_id integer not null references doc(id) on delete cascade,
  rev text not null,
  cn_id integer not null references cn(id),
  status text not null,
  size text not null,
  updated date not null,
  created_at timestamptz not null default now(),
  unique (doc_id, rev)
);

create index if not exists idx_dataset_ci on dataset (ci_id);
create index if not exists idx_dsrev_dataset on dataset_revision (dataset_id);
create index if not exists idx_dsrev_cn on dataset_revision (cn_id);
create index if not exists idx_dcrev_doc on doc_revision (doc_id);
create index if not exists idx_dcrev_cn on doc_revision (cn_id);

alter table ci enable row level security;
alter table cn enable row level security;
alter table dataset enable row level security;
alter table dataset_revision enable row level security;
alter table doc enable row level security;
alter table doc_revision enable row level security;

-- Single-tenant, no-sign-in demo: data is intentionally public/shared.
drop policy if exists "ci_read" on ci;
create policy "ci_read" on ci for select to anon, authenticated using (true);
drop policy if exists "cn_read" on cn;
create policy "cn_read" on cn for select to anon, authenticated using (true);
drop policy if exists "dataset_read" on dataset;
create policy "dataset_read" on dataset for select to anon, authenticated using (true);
drop policy if exists "dsrev_read" on dataset_revision;
create policy "dsrev_read" on dataset_revision for select to anon, authenticated using (true);
drop policy if exists "doc_read" on doc;
create policy "doc_read" on doc for select to anon, authenticated using (true);
drop policy if exists "dcrev_read" on doc_revision;
create policy "dcrev_read" on doc_revision for select to anon, authenticated using (true);

grant select on ci, cn, dataset, dataset_revision, doc, doc_revision to anon, authenticated, service_role;