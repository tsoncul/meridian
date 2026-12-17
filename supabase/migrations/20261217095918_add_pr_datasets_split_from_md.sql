/*
# Add Properties (PR) datasets for physical CIs

1. Plain-English explanation
   The Physical CI screen is being rebuilt around three elements: a metadata header,
   a small "Properties" pane, and a large "Datasets" browser. Until now the grouped
   attribute values of physical CIs (material, mass, supplier, cost, ...) were stored
   inside the CI's MD (metadata) dataset payload. They now get a dataset of their own
   with the new two-letter code `PR` (Properties), one per physical CI, so the
   metadata payload stays opinion-free (identity + lifecycle only) and properties can
   later be made globally configurable.

2. New data (no structural schema changes — `dataset.dataset_type` is an unconstrained
   char(2), so the new code needs no ALTER):
   - 22 new `PR` datasets (ids 87-108), one per existing physical CI, created by the
     same founding CN as the CI's other datasets (CN 1 for the X1 system, CN 2 for
     Barista One).
   - 24 new rev-A `dataset_revision` rows (ids 87-108, rev A, effectivity from seq 1,
     open-ended), payload shape: { "values": { "<field key>": "<value>", ... } }.
     Field keys come from the baked-in property catalog in the app config.
   - 2 follow-up rev-B rows matching existing pending CNs so no visible value is lost:
     id 109 (dataset 94 / Pack Terminals, CN 4: adds "Crimp"), id 110 (dataset 95 /
     Controller, CN 5: adds "Thermal Derating").
   - CN rows 1-5 get the new revision ids appended to `affected_revisions`
     (idempotent: deduplicated union).
3. Modified data
   - Every `dataset_revision` payload that still carries an `attributes` key (the old
     metadata-borne attributes of physical CIs) has that key removed via the jsonb `-`
     operator. The values were copied into the PR datasets above, so nothing is lost.
     This matches the new MD payload contract (no `attributes`).
4. Security changes
   - None. The existing SELECT policies and grants on `dataset` / `dataset_revision`
     / `cn` already cover the new rows.

Notes: idempotent via explicit ids + `on conflict do nothing`; the attribute-strip
update is naturally idempotent (no-op once the key is gone). Safe to re-run.
*/

insert into dataset (id, ci_id, dataset_type, created_by_cn)
overriding system value
values
  (87, 90010, 'PR', 1), (88, 90011, 'PR', 1), (89, 90012, 'PR', 1), (90, 90013, 'PR', 1),
  (91, 90014, 'PR', 1), (92, 90015, 'PR', 1), (93, 90016, 'PR', 1), (94, 90017, 'PR', 1),
  (95, 90018, 'PR', 1), (96, 90019, 'PR', 1), (97, 90020, 'PR', 1), (98, 90021, 'PR', 1),
  (99, 90022, 'PR', 1), (100, 90023, 'PR', 1), (101, 90024, 'PR', 1), (102, 90025, 'PR', 1),
  (103, 90210, 'PR', 2), (104, 90211, 'PR', 2), (105, 90212, 'PR', 2),
  (106, 90213, 'PR', 2), (107, 90214, 'PR', 2), (108, 90215, 'PR', 2)
on conflict (id) do nothing;

insert into dataset_revision (id, dataset_id, rev, cn_id, effectivity_from, effectivity_to, payload)
overriding system value
values
  (87, 87, 'A', 1, 1, null, $${"values":{"material":"6061-T6 Aluminium","mass":"3.42 kg","wheelSize":"27.5 in","process":"TIG welded, CNC machined","finish":"Anodized, matte black","rohs":"Compliant","ceMark":"Required"}}$$::jsonb),
  (88, 88, 'A', 1, 1, null, $${"values":{"material":"6061-T6 Aluminium","mass":"1.85 kg","tubeSet":"Hydroformed 6061","process":"Hydroformed, heat treated T6","supplier":"Kova Metals"}}$$::jsonb),
  (89, 89, 'A', 1, 1, null, $${"values":{"material":"6061-T6 Aluminium","mass":"0.92 kg","process":"Welded, machined dropouts","supplier":"Kova Metals"}}$$::jsonb),
  (90, 90, 'A', 1, 1, null, $${"values":{"travel":"120 mm","steerer":"Tapered 1.5\"","mass":"1.98 kg","supplier":"Marzocchi","unitCost":"$410.00","leadTime":"6 wks"}}$$::jsonb),
  (91, 91, 'A', 1, 1, null, $${"values":{"ratedPower":"250 W","peakTorque":"85 Nm","voltage":"36 V","supplier":"Bafang","unitCost":"$285.00","leadTime":"10 wks","en15194":"Compliant"}}$$::jsonb),
  (92, 92, 'A', 1, 1, null, $${"values":{"capacity":"630 Wh","configuration":"13S4P 21700","voltage":"36 V nominal","mass":"3.6 kg","ipRating":"IP67","un383":"Certified"}}$$::jsonb),
  (93, 93, 'A', 1, 1, null, $${"values":{"cells":"13S","balancing":"Passive, 120 mA","comms":"CAN 2.0B","supplier":"JiDRT","unitCost":"$34.50"}}$$::jsonb),
  (94, 94, 'A', 1, 1, null, $${"values":{"contact":"Nickel-plated copper","continuous":"25 A"}}$$::jsonb),
  (95, 95, 'A', 1, 1, null, $${"values":{"phaseCurrent":"18 A rms","comms":"CAN 2.0B","ipRating":"IP67","supplier":"Spintend","unitCost":"$96.00","leadTime":"8 wks"}}$$::jsonb),
  (96, 96, 'A', 1, 1, null, $${"values":{"panel":"2.8 in TFT","bus":"CAN","supplier":"Bafang","unitCost":"$42.00"}}$$::jsonb),
  (97, 97, 'A', 1, 1, null, $${"values":{"rim":"30 mm, tubeless","spokes":"CX-Ray, 28/28"}}$$::jsonb),
  (98, 98, 'A', 1, 1, null, $${"values":{"type":"Freehub, clutch","supplier":"Novatec","unitCost":"$58.00"}}$$::jsonb),
  (99, 99, 'A', 1, 1, null, $${"values":{"rotor":"203 / 180 mm","fluid":"Mineral oil","supplier":"Shimano","unitCost":"$128.00","leadTime":"4 wks"}}$$::jsonb),
  (100, 100, 'A', 1, 1, null, $${"values":{"connectors":"M8 / Julet waterproof","length":"1.85 m"}}$$::jsonb),
  (101, 101, 'A', 1, 1, null, $${"values":{"supplier":"Wurth","unitCost":"$22.00"}}$$::jsonb),
  (102, 102, 'A', 1, 1, null, $${"values":{"color":"Graphite / Signal Orange","process":"Powder coat"}}$$::jsonb),
  (103, 103, 'A', 2, 1, null, $${"values":{"material":"Stainless 304","mass":"8.1 kg","process":"Laser cut, TIG welded, brushed"}}$$::jsonb),
  (104, 104, 'A', 2, 1, null, $${"values":{"volume":"1.8 L","power":"1400 W","range":"93–96 °C","ped":"Cat III, Module B"}}$$::jsonb),
  (105, 105, 'A', 2, 1, null, $${"values":{"pressure":"15 bar max","noise":"< 58 dB(A)","supplier":"Ulka","unitCost":"$38.00"}}$$::jsonb),
  (106, 106, 'A', 2, 1, null, $${"values":{"thermosyphon":"Passive loop","supplier":"Adapt my coffee","unitCost":"$62.00"}}$$::jsonb),
  (107, 107, 'A', 2, 1, null, $${"values":{"loop":"PID 10 Hz","sensors":"2x PT1000","supplier":"Rancilio ODM","unitCost":"$45.00"}}$$::jsonb),
  (108, 108, 'A', 2, 1, null, $${"values":{"diameter":"58 mm","handle":"Walnut"}}$$::jsonb),
  (109, 94, 'B', 4, 1, null, $${"values":{"contact":"Nickel-plated copper","continuous":"25 A","crimp":"Barrel 2.4 mm (rev B)"}}$$::jsonb),
  (110, 95, 'B', 5, 1, null, $${"values":{"phaseCurrent":"18 A rms","comms":"CAN 2.0B","ipRating":"IP67","thermalDerating":"Yes (rev B)","supplier":"Spintend","unitCost":"$96.00","leadTime":"8 wks"}}$$::jsonb)
on conflict (id) do nothing;

-- Append the new revision ids to the founding CNs' affected-revision lists (dedup = idempotent).
update cn set affected_revisions = (
  select array_agg(distinct r) from unnest(affected_revisions || '{87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102}'::integer[]) as r
) where id = 1;
update cn set affected_revisions = (
  select array_agg(distinct r) from unnest(affected_revisions || '{103,104,105,106,107,108}'::integer[]) as r
) where id = 2;
update cn set affected_revisions = (
  select array_agg(distinct r) from unnest(affected_revisions || '{109}'::integer[]) as r
) where id = 4;
update cn set affected_revisions = (
  select array_agg(distinct r) from unnest(affected_revisions || '{110}'::integer[]) as r
) where id = 5;

-- Attributes now live in the PR datasets; strip them from every MD payload.
update dataset_revision set payload = payload - 'attributes' where payload ? 'attributes';
