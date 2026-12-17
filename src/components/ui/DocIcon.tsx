import { FileText, FileCode, FileImage, FileSpreadsheet, FileCog, FileTerminal } from 'lucide-react';
import type { DocKind } from '@/data/ui';

const iconMap: Record<DocKind, typeof FileText> = {
  pdf: FileText,
  cad: FileCog,
  image: FileImage,
  sheet: FileSpreadsheet,
  spec: FileTerminal,
  code: FileCode,
};

const colorMap: Record<DocKind, string> = {
  pdf: 'text-red-600 bg-red-50 border-red-200',
  cad: 'text-sky-700 bg-sky-50 border-sky-200',
  image: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  sheet: 'text-emerald-600 bg-emerald-50 border-emerald-200',
  spec: 'text-slate-600 bg-slate-100 border-slate-300',
  code: 'text-slate-700 bg-slate-100 border-slate-300',
};

const labelMap: Record<DocKind, string> = {
  pdf: 'PDF',
  cad: 'CAD',
  image: 'IMG',
  sheet: 'XLS',
  spec: 'SPEC',
  code: 'FW',
};

export function DocIcon({ kind, size = 13 }: { kind: DocKind; size?: number }) {
  const Icon = iconMap[kind];
  return (
    <span className={`inline-flex items-center justify-center w-6 h-6 rounded border shrink-0 ${colorMap[kind]}`}>
      <Icon size={size} strokeWidth={1.8} />
    </span>
  );
}

export function DocLabel({ kind }: { kind: DocKind }) {
  return <span className="font-mono text-2xs text-slate-500">{labelMap[kind]}</span>;
}
