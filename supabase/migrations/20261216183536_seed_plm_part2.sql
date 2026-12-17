-- # Seed PLM demo data, part 2: datasets and revisions
--
-- Creates the 86 datasets (one per CI/type combination, mirroring the mock connector
-- ordering) and their initial rev-A revisions plus the 7 follow-up revisions created by
-- change notifications 3-6. Payloads are stored as jsonb exactly in the shape the
-- frontend resolver expects. Finally wires each CN's affected_revisions array.

insert into dataset (id, ci_id, dataset_type, created_by_cn)
overriding system value
values
  (1, 90001, 'MD', 1), (2, 90001, 'BE', 1), (3, 90001, 'BM', 1), (4, 90001, 'BS', 1),
  (5, 90001, 'BF', 1), (6, 90001, 'MR', 1), (7, 90001, 'DO', 1),
  (8, 90010, 'MD', 1), (9, 90010, 'DO', 1),
  (10, 90011, 'MD', 1), (11, 90011, 'DO', 1),
  (12, 90012, 'MD', 1), (13, 90012, 'DO', 1),
  (14, 90013, 'MD', 1), (15, 90013, 'DO', 1),
  (16, 90014, 'MD', 1), (17, 90014, 'DO', 1),
  (18, 90015, 'MD', 1), (19, 90015, 'DO', 1),
  (20, 90016, 'MD', 1), (21, 90016, 'DO', 1),
  (22, 90017, 'MD', 1), (23, 90017, 'DO', 1),
  (24, 90018, 'MD', 1), (25, 90018, 'DO', 1),
  (26, 90019, 'MD', 1), (27, 90019, 'DO', 1),
  (28, 90020, 'MD', 1), (29, 90020, 'DO', 1),
  (30, 90021, 'MD', 1), (31, 90021, 'DO', 1),
  (32, 90022, 'MD', 1), (33, 90022, 'DO', 1),
  (34, 90023, 'MD', 1), (35, 90023, 'DO', 1),
  (36, 90024, 'MD', 1), (37, 90024, 'DO', 1),
  (38, 90025, 'MD', 1), (39, 90025, 'DO', 1),
  (40, 90010, 'BE', 1), (41, 90015, 'BE', 1), (42, 90020, 'BE', 1), (43, 90010, 'BM', 1),
  (44, 90100, 'MD', 1), (45, 90101, 'MD', 1), (46, 90102, 'MD', 1), (47, 90103, 'MD', 1),
  (48, 90104, 'MD', 1), (49, 90105, 'MD', 1), (50, 90106, 'MD', 1), (51, 90107, 'MD', 1),
  (52, 90108, 'MD', 1), (53, 90109, 'MD', 1), (54, 90110, 'MD', 1), (55, 90111, 'MD', 1),
  (56, 90112, 'MD', 1), (57, 90113, 'MD', 1),
  (58, 90100, 'BF', 1), (59, 90103, 'BF', 1), (60, 90105, 'BF', 1), (61, 90108, 'BF', 1),
  (62, 90002, 'MD', 2), (63, 90002, 'BE', 2), (64, 90002, 'BF', 2), (65, 90002, 'MR', 2), (66, 90002, 'DO', 2),
  (67, 90210, 'MD', 2), (68, 90210, 'DO', 2),
  (69, 90211, 'MD', 2), (70, 90211, 'DO', 2),
  (71, 90212, 'MD', 2), (72, 90212, 'DO', 2),
  (73, 90213, 'MD', 2), (74, 90213, 'DO', 2),
  (75, 90214, 'MD', 2), (76, 90214, 'DO', 2),
  (77, 90215, 'MD', 2), (78, 90215, 'DO', 2),
  (79, 90210, 'BE', 2),
  (80, 90300, 'MD', 2), (81, 90301, 'MD', 2), (82, 90302, 'MD', 2),
  (83, 90303, 'MD', 2), (84, 90304, 'MD', 2), (85, 90305, 'MD', 2),
  (86, 90300, 'BF', 2)
on conflict (id) do nothing;

-- Initial rev-A revisions: revision id mirrors dataset id; CN 1 for the X1 datasets
-- (ids 1-61), CN 2 for the Barista One datasets (ids 62-86).
insert into dataset_revision (id, dataset_id, rev, cn_id, effectivity_from, effectivity_to, payload)
overriding system value
select id, id, 'A', case when id <= 61 then 1 else 2 end, 1, null, payload
from (values
  (1, $${"number":"HX-0001","name":"Halcyon X1 E-Bike","category":"Light Electric Vehicle","status":"Released"}$$::jsonb),
  (2, $$[{"ciId":90010,"qty":1,"refDes":"L0"}]$$::jsonb),
  (3, $$[{"ciId":90010,"qty":1,"refDes":"L0"}]$$::jsonb),
  (4, $$[{"ciId":90015,"qty":1,"refDes":"SVC-01"},{"ciId":90016,"qty":1,"refDes":"SVC-02"},{"ciId":90020,"qty":1,"refDes":"SVC-03"},{"ciId":90023,"qty":1,"refDes":"SVC-04"},{"ciId":90014,"qty":1,"refDes":"SVC-05"},{"ciId":90025,"qty":1,"refDes":"SVC-06"}]$$::jsonb),
  (5, $$[{"ciId":90100,"qty":1},{"ciId":90105,"qty":1},{"ciId":90107,"qty":1},{"ciId":90108,"qty":1},{"ciId":90112,"qty":1},{"ciId":90113,"qty":1},{"ciId":90114,"qty":1}]$$::jsonb),
  (6, $$[{"functionalId":90100,"physicalId":90015,"kind":"implements"},{"functionalId":90101,"physicalId":90022,"kind":"implements"},{"functionalId":90102,"physicalId":90015,"kind":"implements"},{"functionalId":90103,"physicalId":90016,"kind":"implements"},{"functionalId":90104,"physicalId":90017,"kind":"implements"},{"functionalId":90105,"physicalId":90020,"kind":"implements"},{"functionalId":90106,"physicalId":90019,"kind":"implements","note":"Control logic split: assist calc in controller FW, rider I/O on display"},{"functionalId":90107,"physicalId":90023,"kind":"implements"},{"functionalId":90108,"physicalId":90010,"kind":"implements"},{"functionalId":90109,"physicalId":90010,"kind":"implements"},{"functionalId":90109,"physicalId":90021,"kind":"implements"},{"functionalId":90110,"physicalId":90016,"kind":"implements","note":"Sealing verified at pack level (IP67)"},{"functionalId":90110,"physicalId":90024,"kind":"partial","note":"Connectors sealed, display head unsealed — open risk"},{"functionalId":90112,"physicalId":90024,"kind":"implements"},{"functionalId":90113,"physicalId":90015,"kind":"partial","note":"Drive removal requires frame pivot tool — not yet standard kit"},{"functionalId":90114,"physicalId":90014,"kind":"shared"}]$$::jsonb),
  (7, $${"docIds":[5015,5020,5019]}$$::jsonb),
  (8, $${"number":"HX-1001","name":"Frame Assembly, Main","category":"Assembly","status":"Released","attributes":[{"group":"Mechanical","fields":[{"label":"Material","value":"6061-T6 Aluminium"},{"label":"Mass","value":"3.42 kg"},{"label":"Wheel Size","value":"27.5 in"}]},{"group":"Manufacturing","fields":[{"label":"Process","value":"TIG welded, CNC machined"},{"label":"Finish","value":"Anodized, matte black"}]},{"group":"Compliance","fields":[{"label":"RoHS","value":"Compliant"},{"label":"CE Mark","value":"Required"}]}]}$$::jsonb),
  (9, $${"docIds":[5001,5007,5008,5016]}$$::jsonb),
  (10, $${"number":"HX-1010","name":"Front Triangle, Hydro","category":"Machined Part","status":"Released","attributes":[{"group":"Mechanical","fields":[{"label":"Material","value":"6061-T6 Aluminium"},{"label":"Mass","value":"1.85 kg"},{"label":"Tube Set","value":"Hydroformed 6061"}]},{"group":"Manufacturing","fields":[{"label":"Process","value":"Hydroformed, heat treated T6"},{"label":"Supplier","value":"Kova Metals"}]}]}$$::jsonb),
  (11, $${"docIds":[5007,5016]}$$::jsonb),
  (12, $${"number":"HX-1011","name":"Rear Swingarm","category":"Machined Part","status":"Released","attributes":[{"group":"Mechanical","fields":[{"label":"Material","value":"6061-T6 Aluminium"},{"label":"Mass","value":"0.92 kg"}]},{"group":"Manufacturing","fields":[{"label":"Process","value":"Welded, machined dropouts"},{"label":"Supplier","value":"Kova Metals"}]}]}$$::jsonb),
  (13, $$[]$$::jsonb),
  (14, $${"number":"HX-1020","name":"Fork, Suspension","category":"Purchased","status":"Released","attributes":[{"group":"Mechanical","fields":[{"label":"Travel","value":"120 mm"},{"label":"Steerer","value":"Tapered 1.5\""},{"label":"Mass","value":"1.98 kg"}]},{"group":"Sourcing","fields":[{"label":"Supplier","value":"Marzocchi"},{"label":"Unit Cost","value":"$410.00"},{"label":"Lead Time","value":"6 wks"}]}]}$$::jsonb),
  (15, $${"docIds":[5012]}$$::jsonb),
  (16, $${"number":"HX-2001","name":"Drive Unit, Mid-Motor","category":"Purchased","status":"Released","attributes":[{"group":"Electrical","fields":[{"label":"Rated Power","value":"250 W"},{"label":"Peak Torque","value":"85 Nm"},{"label":"Voltage","value":"36 V"}]},{"group":"Sourcing","fields":[{"label":"Supplier","value":"Bafang"},{"label":"Unit Cost","value":"$285.00"},{"label":"Lead Time","value":"10 wks"}]},{"group":"Compliance","fields":[{"label":"EN 15194","value":"Compliant"}]}]}$$::jsonb),
  (17, $${"docIds":[5002,5003,5004]}$$::jsonb),
  (18, $${"number":"HX-2010","name":"Battery Pack, 630 Wh","category":"Assembly","status":"Released","attributes":[{"group":"Electrical","fields":[{"label":"Capacity","value":"630 Wh"},{"label":"Configuration","value":"13S4P 21700"},{"label":"Voltage","value":"36 V nominal"}]},{"group":"Mechanical","fields":[{"label":"Mass","value":"3.6 kg"},{"label":"IP Rating","value":"IP67"}]},{"group":"Compliance","fields":[{"label":"UN 38.3","value":"Certified"}]}]}$$::jsonb),
  (19, $${"docIds":[5005,5006,5017]}$$::jsonb),
  (20, $${"number":"HX-2011","name":"BMS Board","category":"Purchased","status":"Released","attributes":[{"group":"Electrical","fields":[{"label":"Cells","value":"13S"},{"label":"Balancing","value":"Passive, 120 mA"},{"label":"Comms","value":"CAN 2.0B"}]},{"group":"Sourcing","fields":[{"label":"Supplier","value":"JiDRT"},{"label":"Unit Cost","value":"$34.50"}]}]}$$::jsonb),
  (21, $${"docIds":[5006]}$$::jsonb),
  (22, $${"number":"HX-2012","name":"Pack Terminals + Busbars","category":"Assembly","status":"Released","attributes":[{"group":"Electrical","fields":[{"label":"Contact","value":"Nickel-plated copper"},{"label":"Continuous","value":"25 A"}]}]}$$::jsonb),
  (23, $$[]$$::jsonb),
  (24, $${"number":"HX-2100","name":"Controller, CAN","category":"Purchased","status":"In Review","attributes":[{"group":"Electrical","fields":[{"label":"Phase Current","value":"18 A rms"},{"label":"Comms","value":"CAN 2.0B"},{"label":"Protection","value":"IP67"}]},{"group":"Sourcing","fields":[{"label":"Supplier","value":"Spintend"},{"label":"Unit Cost","value":"$96.00"},{"label":"Lead Time","value":"8 wks"}]}]}$$::jsonb),
  (25, $${"docIds":[5009,5010]}$$::jsonb),
  (26, $${"number":"HX-2200","name":"Display, Color TFT","category":"Purchased","status":"Released","attributes":[{"group":"Electrical","fields":[{"label":"Panel","value":"2.8 in TFT"},{"label":"Bus","value":"CAN"}]},{"group":"Sourcing","fields":[{"label":"Supplier","value":"Bafang"},{"label":"Unit Cost","value":"$42.00"}]}]}$$::jsonb),
  (27, $${"docIds":[5011]}$$::jsonb),
  (28, $${"number":"HX-3001","name":"Wheel Set, 27.5","category":"Assembly","status":"Released","attributes":[{"group":"Mechanical","fields":[{"label":"Rim","value":"30 mm, tubeless"},{"label":"Spokes","value":"CX-Ray, 28/28"}]}]}$$::jsonb),
  (29, $${"docIds":[5019]}$$::jsonb),
  (30, $${"number":"HX-3010","name":"Hub, Rear, Gearless","category":"Purchased","status":"Released","attributes":[{"group":"Electrical","fields":[{"label":"Type","value":"Freehub, clutch"}]},{"group":"Sourcing","fields":[{"label":"Supplier","value":"Novatec"},{"label":"Unit Cost","value":"$58.00"}]}]}$$::jsonb),
  (31, $$[]$$::jsonb),
  (32, $${"number":"HX-4001","name":"Brake Set, Hydraulic Disc","category":"Purchased","status":"Released","attributes":[{"group":"Mechanical","fields":[{"label":"Rotor","value":"203 / 180 mm"},{"label":"Fluid","value":"Mineral oil"}]},{"group":"Sourcing","fields":[{"label":"Supplier","value":"Shimano"},{"label":"Unit Cost","value":"$128.00"},{"label":"Lead Time","value":"4 wks"}]}]}$$::jsonb),
  (33, $${"docIds":[5022]}$$::jsonb),
  (34, $${"number":"HX-5001","name":"Harness, Main","category":"Assembly","status":"Released","attributes":[{"group":"Electrical","fields":[{"label":"Connectors","value":"M8 / Julet waterproof"},{"label":"Length","value":"1.85 m"}]}]}$$::jsonb),
  (35, $${"docIds":[5014]}$$::jsonb),
  (36, $${"number":"HX-9001","name":"Hardware Kit, Fasteners","category":"Purchased","status":"Released","attributes":[{"group":"Sourcing","fields":[{"label":"Supplier","value":"Wurth"},{"label":"Unit Cost","value":"$22.00"}]}]}$$::jsonb),
  (37, $$[]$$::jsonb),
  (38, $${"number":"HX-9002","name":"Decal Set + Paint Kit","category":"Consumable","status":"Released","attributes":[{"group":"Manufacturing","fields":[{"label":"Color","value":"Graphite / Signal Orange"},{"label":"Process","value":"Powder coat"}]}]}$$::jsonb),
  (39, $${"docIds":[5021]}$$::jsonb),
  (40, $$[{"ciId":90011,"qty":1,"refDes":"1.1"},{"ciId":90012,"qty":1,"refDes":"1.2"},{"ciId":90013,"qty":1,"refDes":"2.1"},{"ciId":90014,"qty":1,"refDes":"3.1"},{"ciId":90015,"qty":1,"refDes":"3.2"},{"ciId":90018,"qty":1,"refDes":"3.3"},{"ciId":90019,"qty":1,"refDes":"3.4"},{"ciId":90020,"qty":1,"refDes":"4.1"},{"ciId":90022,"qty":1,"refDes":"5.1"},{"ciId":90023,"qty":1,"refDes":"6.1"},{"ciId":90024,"qty":1,"refDes":"9.1"},{"ciId":90025,"qty":1,"refDes":"9.2"}]$$::jsonb),
  (41, $$[{"ciId":90016,"qty":1,"refDes":"3.2.1"},{"ciId":90017,"qty":1,"refDes":"3.2.2"}]$$::jsonb),
  (42, $$[{"ciId":90021,"qty":1,"refDes":"4.1.1"}]$$::jsonb),
  (43, $$[{"ciId":90025,"qty":1,"refDes":"OP-010"},{"ciId":90013,"qty":1,"refDes":"OP-020"},{"ciId":90014,"qty":1,"refDes":"OP-030"},{"ciId":90018,"qty":1,"refDes":"OP-030"},{"ciId":90019,"qty":1,"refDes":"OP-030"},{"ciId":90023,"qty":1,"refDes":"OP-040"},{"ciId":90020,"qty":1,"refDes":"OP-050"},{"ciId":90022,"qty":1,"refDes":"OP-060"},{"ciId":90024,"qty":1,"refDes":"OP-070"},{"ciId":90015,"qty":1,"refDes":"OP-080"}]$$::jsonb),
  (44, $${"number":"F.1","name":"Provide motive power","category":"Function","status":"Released","description":"Convert stored electrical energy into propulsion at the rear wheel within legal power limits.","requirements":[{"label":"Peak torque","value":">= 80 Nm at crank"},{"label":"Rated power","value":"250 W continuous (EU)"},{"label":"Efficiency","value":">= 78% system"}]}$$::jsonb),
  (45, $${"number":"F.1.1","name":"Drive the rear wheel","category":"Function","status":"Released","description":"Transmit motor torque to the rear wheel through a gearless hub interface.","requirements":[{"label":"Torque path","value":"85 Nm peak"}]}$$::jsonb),
  (46, $${"number":"F.1.2","name":"Generate tractive effort","category":"Function","status":"Released","description":"Mid-motor conversion of battery DC power into mechanical crank torque.","requirements":[{"label":"Continuous","value":"250 W"},{"label":"Cut-off","value":"25 km/h"}]}$$::jsonb),
  (47, $${"number":"F.1.3","name":"Supply drive energy","category":"Function","status":"Released","description":"Store and deliver energy at required C-rate across the mission profile.","requirements":[{"label":"Capacity","value":">= 620 Wh"},{"label":"Discharge","value":"25 A continuous"},{"label":"Cycles","value":">= 800 to 80% SoH"}]}$$::jsonb),
  (48, $${"number":"F.1.3.1","name":"Protect cells","category":"Function","status":"In Review","description":"Prevent over-charge, over-discharge and thermal runaway; balance series string.","requirements":[{"label":"Cell ΔV","value":"< 30 mV after balance"}]}$$::jsonb),
  (49, $${"number":"F.2","name":"Command and display","category":"Function","status":"Released","description":"Allow the rider to set assist level and read state of ride data.","requirements":[{"label":"Latency","value":"< 50 ms command-to-torque"}]}$$::jsonb),
  (50, $${"number":"F.2.1","name":"Process rider input","category":"Function","status":"Released","description":"Sample cadence, torque and brake sensors; compute assist demand.","requirements":[{"label":"Sampling","value":"100 Hz"}]}$$::jsonb),
  (51, $${"number":"F.3","name":"Decelerate and hold","category":"Function","status":"Released","description":"Provide speed control and parking hold on grades up to 15%.","requirements":[{"label":"Stopping","value":"4 m from 25 km/h"}]}$$::jsonb),
  (52, $${"number":"F.4","name":"Protect the rider","category":"Function","status":"Released","description":"Maintain structural integrity under bump and crash loads; isolate live parts.","requirements":[{"label":"Frame test","value":"ISO 4210-2"},{"label":"IP rating","value":"IPX5 system"}]}$$::jsonb),
  (53, $${"number":"F.4.1","name":"Carry loads","category":"Function","status":"Released","description":"Transfer rider and payload loads from wheels to the frame structure.","requirements":[{"label":"System mass","value":"140 kg max"}]}$$::jsonb),
  (54, $${"number":"F.4.2","name":"Isolate electronics","category":"Function","status":"Released","description":"Seal connectors and housings against water and dust ingress.","requirements":[{"label":"Sealing","value":"IP67 at pack"}]}$$::jsonb),
  (55, $${"number":"F.5","name":"Distribute power and signals","category":"Function","status":"Released","description":"Route power and CAN bus between drive, pack, controller and display.","requirements":[{"label":"Drop","value":"< 2% at max load"}]}$$::jsonb),
  (56, $${"number":"F.6","name":"Support service operations","category":"Function","status":"In Review","description":"Enable removal and replacement of serviceable parts with standard tools.","requirements":[{"label":"MTTR","value":"< 30 min for drive"}]}$$::jsonb),
  (57, $${"number":"F.7","name":"Provide rider interface","category":"Function","status":"Released","description":"Ergonomic contact points: saddle, grips, pedals, display position.","requirements":[{"label":"Fit range","value":"S–XL (1.55–1.95 m)"}]}$$::jsonb),
  (58, $$[{"ciId":90101,"qty":1},{"ciId":90102,"qty":1},{"ciId":90103,"qty":1}]$$::jsonb),
  (59, $$[{"ciId":90104,"qty":1}]$$::jsonb),
  (60, $$[{"ciId":90106,"qty":1}]$$::jsonb),
  (61, $$[{"ciId":90109,"qty":1},{"ciId":90110,"qty":1}]$$::jsonb),
  (62, $${"number":"BR-0001","name":"Barista One Espresso Machine","category":"Home Appliance","status":"Released"}$$::jsonb),
  (63, $$[{"ciId":90210,"qty":1,"refDes":"L0"}]$$::jsonb),
  (64, $$[{"ciId":90300,"qty":1},{"ciId":90303,"qty":1},{"ciId":90304,"qty":1},{"ciId":90305,"qty":1}]$$::jsonb),
  (65, $$[{"functionalId":90300,"physicalId":90214,"kind":"implements"},{"functionalId":90301,"physicalId":90211,"kind":"implements"},{"functionalId":90301,"physicalId":90215,"kind":"implements","note":"PID loop closed via control board"},{"functionalId":90302,"physicalId":90212,"kind":"implements"},{"functionalId":90302,"physicalId":90214,"kind":"implements"},{"functionalId":90303,"physicalId":90211,"kind":"shared"},{"functionalId":90304,"physicalId":90215,"kind":"partial","note":"Dry-run protection pending firmware — open risk"},{"functionalId":90305,"physicalId":90215,"kind":"implements"}]$$::jsonb),
  (66, $${"docIds":[5030,5031]}$$::jsonb),
  (67, $${"number":"BR-1001","name":"Body Assembly, Chassis","category":"Assembly","status":"Released","attributes":[{"group":"Mechanical","fields":[{"label":"Material","value":"Stainless 304"},{"label":"Mass","value":"8.1 kg"}]},{"group":"Manufacturing","fields":[{"label":"Process","value":"Laser cut, TIG welded, brushed"}]}]}$$::jsonb),
  (68, $${"docIds":[5030]}$$::jsonb),
  (69, $${"number":"BR-1010","name":"Boiler, Dual Zone","category":"Purchased","status":"Released","attributes":[{"group":"Thermal","fields":[{"label":"Volume","value":"1.8 L"},{"label":"Power","value":"1400 W"},{"label":"Range","value":"93–96 °C"}]},{"group":"Compliance","fields":[{"label":"PED","value":"Cat III, Module B"}]}]}$$::jsonb),
  (70, $${"docIds":[5031]}$$::jsonb),
  (71, $${"number":"BR-1020","name":"Pump, Vibration 48 W","category":"Purchased","status":"Released","attributes":[{"group":"Mechanical","fields":[{"label":"Pressure","value":"15 bar max"},{"label":"Noise","value":"< 58 dB(A)"}]},{"group":"Sourcing","fields":[{"label":"Supplier","value":"Ulka"},{"label":"Unit Cost","value":"$38.00"}]}]}$$::jsonb),
  (72, $$[]$$::jsonb),
  (73, $${"number":"BR-1030","name":"Group Head, E61","category":"Purchased","status":"Released","attributes":[{"group":"Thermal","fields":[{"label":"Thermosyphon","value":"Passive loop"}]},{"group":"Sourcing","fields":[{"label":"Supplier","value":"Adapt my coffee"},{"label":"Unit Cost","value":"$62.00"}]}]}$$::jsonb),
  (74, $$[]$$::jsonb),
  (75, $${"number":"BR-1040","name":"Control Board, PID","category":"Purchased","status":"In Review","attributes":[{"group":"Electrical","fields":[{"label":"Loop","value":"PID 10 Hz"},{"label":"Sensors","value":"2x PT1000"}]},{"group":"Sourcing","fields":[{"label":"Supplier","value":"Rancilio ODM"},{"label":"Unit Cost","value":"$45.00"}]}]}$$::jsonb),
  (76, $$[]$$::jsonb),
  (77, $${"number":"BR-1050","name":"Portafilter, 58 mm","category":"Purchased","status":"Released","attributes":[{"group":"Mechanical","fields":[{"label":"Diameter","value":"58 mm"},{"label":"Handle","value":"Walnut"}]}]}$$::jsonb),
  (78, $$[]$$::jsonb),
  (79, $$[{"ciId":90211,"qty":1,"refDes":"1.1"},{"ciId":90212,"qty":1,"refDes":"1.2"},{"ciId":90213,"qty":1,"refDes":"1.3"},{"ciId":90214,"qty":1,"refDes":"2.1"},{"ciId":90215,"qty":1,"refDes":"3.1"}]$$::jsonb),
  (80, $${"number":"BR-F.1","name":"Brew espresso","category":"Function","status":"Released","description":"Deliver water at brew temperature and pressure through the group head.","requirements":[{"label":"Brew temp","value":"93 ± 1 °C"},{"label":"Pressure","value":"9 bar"}]}$$::jsonb),
  (81, $${"number":"BR-F.1.1","name":"Heat brew water","category":"Function","status":"Released","description":"Maintain brew thermostat band via PID-controlled element.","requirements":[{"label":"Stability","value":"± 0.5 °C"}]}$$::jsonb),
  (82, $${"number":"BR-F.1.2","name":"Generate brew pressure","category":"Function","status":"Released","description":"Pump and group head create 9 bar across the puck.","requirements":[{"label":"Pre-infusion","value":"3 s at 3 bar"}]}$$::jsonb),
  (83, $${"number":"BR-F.2","name":"Steam and froth milk","category":"Function","status":"Released","description":"Provide dry steam at wand for texturing.","requirements":[{"label":"Steam pressure","value":"1.2 bar"}]}$$::jsonb),
  (84, $${"number":"BR-F.3","name":"Protect the user","category":"Function","status":"Released","description":"Thermal cutoffs, dry-run protection and splash guarding.","requirements":[{"label":"Cutoff","value":"Dual, redundant"}]}$$::jsonb),
  (85, $${"number":"BR-F.4","name":"Interface with operator","category":"Function","status":"In Review","description":"Shot timer, boiler gauges, ergonomic portafilter interface.","requirements":[{"label":"Display","value":"Shot timer ± 1 s"}]}$$::jsonb),
  (86, $$[{"ciId":90301,"qty":1},{"ciId":90302,"qty":1}]$$::jsonb)
) as t(id, payload)
on conflict (id) do nothing;

-- Follow-up revisions created by the change CNs (DEV-0038, ECO-0041, ECR-0042, ECR-0040).
insert into dataset_revision (id, dataset_id, rev, cn_id, effectivity_from, effectivity_to, payload)
overriding system value
values
  (1008, 38, 'B', 3, 1, null, $${"number":"HX-9002","name":"Decal Set + Paint Kit","category":"Consumable","status":"Released","attributes":[{"group":"Manufacturing","fields":[{"label":"Color","value":"Graphite / Signal Orange"},{"label":"Process","value":"Powder coat"}]}]}$$::jsonb),
  (3001, 39, 'B', 3, 1, null, $${"docIds":[5021]}$$::jsonb),
  (2008, 22, 'B', 4, 1, null, $${"number":"HX-2012","name":"Pack Terminals + Busbars","category":"Assembly","status":"Released","attributes":[{"group":"Electrical","fields":[{"label":"Contact","value":"Nickel-plated copper"},{"label":"Continuous","value":"25 A"},{"label":"Crimp","value":"Barrel 2.4 mm (rev B)"}]}]}$$::jsonb),
  (2015, 23, 'B', 4, 1, null, $${"docIds":[5017,5018]}$$::jsonb),
  (2019, 24, 'B', 5, 1, null, $${"number":"HX-2100","name":"Controller, CAN","category":"Purchased","status":"In Review","attributes":[{"group":"Electrical","fields":[{"label":"Phase Current","value":"18 A rms"},{"label":"Comms","value":"CAN 2.0B"},{"label":"Protection","value":"IP67"},{"label":"Thermal Derating","value":"Yes (rev B)"}]},{"group":"Sourcing","fields":[{"label":"Supplier","value":"Spintend"},{"label":"Unit Cost","value":"$96.00"},{"label":"Lead Time","value":"8 wks"}]}]}$$::jsonb),
  (1015, 25, 'B', 5, 1, null, $${"docIds":[5009,5010]}$$::jsonb),
  (3010, 4, 'B', 6, 1, null, $$[{"ciId":90015,"qty":1,"refDes":"SVC-01"},{"ciId":90016,"qty":1,"refDes":"SVC-02"},{"ciId":90020,"qty":1,"refDes":"SVC-03"},{"ciId":90023,"qty":1,"refDes":"SVC-04"},{"ciId":90014,"qty":1,"refDes":"SVC-05"},{"ciId":90025,"qty":1,"refDes":"SVC-06"},{"ciId":90024,"qty":1,"refDes":"SVC-07"}]$$::jsonb)
on conflict (id) do nothing;

-- Wire the CNs' affected-revision arrays to the revisions they bring into effect.
update cn set affected_revisions = '{1008,3001}' where id = 3;
update cn set affected_revisions = '{2008,2015}' where id = 4;
update cn set affected_revisions = '{2019,1015}' where id = 5;
update cn set affected_revisions = '{3010}' where id = 6;