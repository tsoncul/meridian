// Central dataset definition registry: how each dataset type is presented in the UI.
// App-config today; the fields, categories and types are meant to become globally
// configurable later — screens must not hard-code any of it.
import type { DatasetType } from '@/plm/types';

// ---- Property catalog (baked-in for now) ----

export interface PropertyField {
  key: string;
  label: string;
}

export interface PropertyCategory {
  id: string;
  label: string;
  fields: PropertyField[];
}

export const PROPERTY_CATALOG: PropertyCategory[] = [
  {
    id: 'mechanical',
    label: 'Mechanical',
    fields: [
      { key: 'material', label: 'Material' },
      { key: 'mass', label: 'Mass' },
      { key: 'wheelSize', label: 'Wheel Size' },
      { key: 'tubeSet', label: 'Tube Set' },
      { key: 'travel', label: 'Travel' },
      { key: 'steerer', label: 'Steerer' },
      { key: 'rim', label: 'Rim' },
      { key: 'spokes', label: 'Spokes' },
      { key: 'rotor', label: 'Rotor' },
      { key: 'fluid', label: 'Fluid' },
      { key: 'diameter', label: 'Diameter' },
      { key: 'handle', label: 'Handle' },
      { key: 'connectors', label: 'Connectors' },
      { key: 'length', label: 'Length' },
      { key: 'contact', label: 'Contact' },
      { key: 'continuous', label: 'Continuous' },
      { key: 'crimp', label: 'Crimp' },
      { key: 'pressure', label: 'Pressure' },
      { key: 'noise', label: 'Noise' },
    ],
  },
  {
    id: 'electrical',
    label: 'Electrical',
    fields: [
      { key: 'ratedPower', label: 'Rated Power' },
      { key: 'peakTorque', label: 'Peak Torque' },
      { key: 'voltage', label: 'Voltage' },
      { key: 'capacity', label: 'Capacity' },
      { key: 'configuration', label: 'Configuration' },
      { key: 'ipRating', label: 'IP Rating' },
      { key: 'cells', label: 'Cells' },
      { key: 'balancing', label: 'Balancing' },
      { key: 'comms', label: 'Comms' },
      { key: 'phaseCurrent', label: 'Phase Current' },
      { key: 'thermalDerating', label: 'Thermal Derating' },
      { key: 'panel', label: 'Panel' },
      { key: 'bus', label: 'Bus' },
      { key: 'loop', label: 'Loop' },
      { key: 'sensors', label: 'Sensors' },
      { key: 'type', label: 'Type' },
    ],
  },
  {
    id: 'thermal',
    label: 'Thermal',
    fields: [
      { key: 'thermosyphon', label: 'Thermosyphon' },
      { key: 'volume', label: 'Volume' },
      { key: 'power', label: 'Power' },
      { key: 'range', label: 'Range' },
    ],
  },
  {
    id: 'sourcing',
    label: 'Sourcing',
    fields: [
      { key: 'supplier', label: 'Supplier' },
      { key: 'unitCost', label: 'Unit Cost' },
      { key: 'leadTime', label: 'Lead Time' },
    ],
  },
  {
    id: 'manufacturing',
    label: 'Manufacturing',
    fields: [
      { key: 'process', label: 'Process' },
      { key: 'finish', label: 'Finish' },
      { key: 'color', label: 'Color' },
    ],
  },
  {
    id: 'compliance',
    label: 'Compliance',
    fields: [
      { key: 'rohs', label: 'RoHS' },
      { key: 'ceMark', label: 'CE Mark' },
      { key: 'en15194', label: 'EN 15194' },
      { key: 'un383', label: 'UN 38.3' },
      { key: 'ped', label: 'PED' },
    ],
  },
];

// ---- Dataset type presentation ----

export type DatasetRenderKind = 'metadata' | 'properties' | 'bom' | 'mapping' | 'documents';

export interface DatasetDef {
  type: DatasetType;
  label: string;
  render: DatasetRenderKind;
  /** The dataset's content panel also lists the attachable documents (DO itself). */
  docSet: boolean;
}

export const DATASET_DEFS: DatasetDef[] = [
  { type: 'MD', label: 'Metadata', render: 'metadata', docSet: false },
  { type: 'PR', label: 'Properties', render: 'properties', docSet: false },
  { type: 'BE', label: 'EBOM — As-Designed', render: 'bom', docSet: false },
  { type: 'BM', label: 'MBOM — As-Planned', render: 'bom', docSet: false },
  { type: 'BS', label: 'SBOM — As-Serviced', render: 'bom', docSet: false },
  { type: 'BF', label: 'Functional Architecture', render: 'bom', docSet: false },
  { type: 'MR', label: 'Mapping Register', render: 'mapping', docSet: false },
  { type: 'DO', label: 'Documents', render: 'documents', docSet: true },
];

const defByType = new Map(DATASET_DEFS.map((d) => [d.type, d]));

export function datasetDef(type: DatasetType): DatasetDef {
  return defByType.get(type) ?? { type, label: type, render: 'metadata', docSet: false };
}

/** Canonical ordering of dataset types in selectors. */
export const DATASET_ORDER: DatasetType[] = DATASET_DEFS.map((d) => d.type);

export function datasetOrder(type: DatasetType): number {
  const i = DATASET_ORDER.indexOf(type);
  return i === -1 ? DATASET_ORDER.length : i;
}
