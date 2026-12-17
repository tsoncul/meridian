-- # Seed PLM demo data, part 1: CI shells, change notifications, documents
--
-- Seeds the demo history exactly as it exists in the mockup connector:
-- 46 configuration items across two systems (Halcyon X1 e-bike, Barista One espresso
-- machine), 6 change notifications (2 implemented baselines, one deviation, one closed
-- ECO, two pending ECRs), and 24 documents with 30 revisions.
--
-- Order: ci -> doc -> cn -> doc_revision (FK dependencies).
-- Affected-revision/doc arrays on cn are filled in part 2, after dataset revisions exist.

insert into ci (id, ci_type, created_by_cn) values
  (90001, 'system', 1), (90002, 'system', 1),
  (90010, 'physical', 1), (90011, 'physical', 1), (90012, 'physical', 1), (90013, 'physical', 1),
  (90014, 'physical', 1), (90015, 'physical', 1), (90016, 'physical', 1), (90017, 'physical', 1),
  (90018, 'physical', 1), (90019, 'physical', 1), (90020, 'physical', 1), (90021, 'physical', 1),
  (90022, 'physical', 1), (90023, 'physical', 1), (90024, 'physical', 1), (90025, 'physical', 1),
  (90100, 'functional', 1), (90101, 'functional', 1), (90102, 'functional', 1), (90103, 'functional', 1),
  (90104, 'functional', 1), (90105, 'functional', 1), (90106, 'functional', 1), (90107, 'functional', 1),
  (90108, 'functional', 1), (90109, 'functional', 1), (90110, 'functional', 1), (90111, 'functional', 1),
  (90112, 'functional', 1), (90113, 'functional', 1),
  (90210, 'physical', 2), (90211, 'physical', 2), (90212, 'physical', 2), (90213, 'physical', 2),
  (90214, 'physical', 2), (90215, 'physical', 2),
  (90300, 'functional', 2), (90301, 'functional', 2), (90302, 'functional', 2), (90303, 'functional', 2),
  (90304, 'functional', 2), (90305, 'functional', 2)
on conflict (id) do nothing;

insert into doc (id, doc_number, kind, created_by_cn) values
  (5001, 'HX-Drive-Assembly-DWG', 'pdf', 1),
  (5002, 'HX-Drive-Spec', 'spec', 1),
  (5003, 'HX-Motor-CAD', 'cad', 1),
  (5004, 'HX-Motor-Datasheet', 'pdf', 1),
  (5005, 'HX-Battery-Pack-Layout', 'cad', 1),
  (5006, 'HX-BMS-Interface-Spec', 'spec', 1),
  (5007, 'HX-Frame-Weld-Plan', 'sheet', 1),
  (5008, 'HX-Frame-Photo', 'image', 1),
  (5009, 'HX-Controller-Schematic', 'pdf', 1),
  (5010, 'HX-Controller-FW', 'code', 1),
  (5011, 'HX-Display-DWG', 'pdf', 1),
  (5012, 'HX-Fork-Datasheet', 'pdf', 1),
  (5013, 'HX-Service-Kit-List', 'sheet', 1),
  (5014, 'HX-Wiring-Harness-DWG', 'pdf', 1),
  (5015, 'HX-General-Arrangement', 'pdf', 1),
  (5016, 'HX-Material-Cert', 'pdf', 1),
  (5017, 'HX-Pack-Terminals', 'cad', 1),
  (5018, 'HX-Torque-Schedule', 'sheet', 1),
  (5019, 'HX-Test-Report', 'pdf', 1),
  (5020, 'HX-Service-Manual', 'pdf', 1),
  (5021, 'HX-Paint-Spec', 'spec', 1),
  (5022, 'HX-Brake-Bleed-Guide', 'pdf', 1),
  (5030, 'BR-General-Arrangement', 'pdf', 2),
  (5031, 'BR-Boiler-Spec', 'spec', 2)
on conflict (id) do nothing;

insert into cn (id, number, title, cn_type, status, priority, raised_by, date, reason, affected_revisions, affected_docs, approvals) values
  (1, 'ECO-0001', 'Establish Halcyon X1 E-Bike baseline', 'ECO', 'Implemented', 'Medium', 'L. Novak', '2026-03-02',
   'Initial release of the X1 system structure, EBOM and functional architecture.', '{}', '{}',
   '[{"name":"S. Whitfield","role":"Change Board","state":"Approved"}]'::jsonb),
  (2, 'ECO-0002', 'Establish Barista One baseline', 'ECO', 'Implemented', 'Medium', 'M. Reyes', '2026-04-11',
   'Initial release of the Barista One system structure.', '{}', '{}',
   '[{"name":"S. Whitfield","role":"Change Board","state":"Approved"}]'::jsonb),
  (3, 'DEV-0038', 'Temporary paint deviation — signal orange shortage', 'Deviation', 'Implemented', 'Low', 'J. Marsh', '2026-10-18',
   'Supplier allocation shortfall on RAL 2009 powder. Approved substitution for 400 units, paint spec rev A marked obsolete.', '{}', '{6121}',
   '[{"name":"J. Marsh","role":"Manufacturing","state":"Approved"},{"name":"S. Whitfield","role":"Change Board","state":"Approved"}]'::jsonb),
  (4, 'ECO-0041', 'Battery terminal crimp spec revision', 'ECO', 'Closed', 'Medium', 'T. Okafor', '2026-11-24',
   'Field returns show intermittent pack contact on 3 units. Crimp barrel length increased; torque schedule updated.', '{}', '{6117,6118}',
   '[{"name":"L. Novak","role":"Electrical","state":"Approved"},{"name":"S. Whitfield","role":"Change Board","state":"Approved"}]'::jsonb),
  (5, 'ECR-0042', 'Upgrade controller to 18 A phase current for X1', 'ECR', 'In Review', 'High', 'L. Novak', '2026-12-02',
   'Rider feedback reports assist fade on sustained 12% climbs. New controller raises continuous phase current and adds thermal derating.', '{}', '{6109,6110,6019}',
   '[{"name":"M. Reyes","role":"Systems Eng","state":"Approved"},{"name":"T. Okafor","role":"Electrical","state":"Approved"},{"name":"S. Whitfield","role":"Change Board","state":"Pending"}]'::jsonb),
  (6, 'ECR-0040', 'Add torque-plate fixture for drive removal', 'ECR', 'Draft', 'Medium', 'P. Lindqvist', '2026-11-30',
   'Service centers report drive removal requires improvised fixture. Adds a dedicated service tool to the SBOM and service manual section.', '{}', '{6120,6022}',
   '[{"name":"S. Whitfield","role":"Change Board","state":"Pending"}]'::jsonb)
on conflict (id) do nothing;

insert into doc_revision (doc_id, rev, cn_id, status, size, updated) values
  (5001, 'C', 1, 'Released', '2.4 MB', '2026-11-04'),
  (5002, 'B', 1, 'Released', '640 KB', '2026-10-12'),
  (5003, 'C', 1, 'Released', '18.2 MB', '2026-11-04'),
  (5004, 'B', 1, 'Released', '1.1 MB', '2026-09-28'),
  (5005, 'B', 1, 'Released', '9.6 MB', '2026-10-30'),
  (5006, 'A', 1, 'Released', '820 KB', '2026-08-15'),
  (5007, 'C', 1, 'Released', '310 KB', '2026-11-18'),
  (5008, '-', 1, 'Released', '2.2 MB', '2026-07-02'),
  (5009, 'C', 1, 'Released', '1.7 MB', '2026-09-20'),
  (5010, 'C', 1, 'Released', '4.4 MB', '2026-09-20'),
  (5011, 'B', 1, 'Released', '1.2 MB', '2026-10-08'),
  (5012, 'A', 1, 'Released', '540 KB', '2026-06-19'),
  (5013, 'B', 1, 'Released', '220 KB', '2026-11-22'),
  (5014, 'C', 1, 'Released', '3.1 MB', '2026-11-10'),
  (5015, 'C', 1, 'Released', '5.4 MB', '2026-11-04'),
  (5016, 'B', 1, 'Released', '480 KB', '2026-10-05'),
  (5017, 'A', 1, 'Released', '3.8 MB', '2026-09-14'),
  (5018, 'A', 1, 'In Review', '190 KB', '2026-12-01'),
  (5019, 'A', 1, 'Released', '2.9 MB', '2026-10-26'),
  (5020, 'B', 1, 'Released', '7.7 MB', '2026-11-28'),
  (5021, 'A', 1, 'Released', '260 KB', '2026-02-11'),
  (5022, 'A', 1, 'Released', '890 KB', '2026-08-30'),
  (5030, 'C', 2, 'Released', '5.1 MB', '2026-11-04'),
  (5031, 'B', 2, 'Released', '620 KB', '2026-10-12'),
  (5009, 'D', 5, 'In Review', '1.8 MB', '2026-12-02'),
  (5010, 'D', 5, 'Draft', '4.5 MB', '2026-12-09'),
  (5017, 'B', 4, 'Released', '3.9 MB', '2026-11-24'),
  (5018, 'B', 4, 'In Review', '195 KB', '2026-12-05'),
  (5021, 'B', 3, 'Obsolete', '270 KB', '2026-10-18'),
  (5020, 'C', 6, 'Draft', '7.8 MB', '2026-12-08')
on conflict (doc_id, rev) do nothing;