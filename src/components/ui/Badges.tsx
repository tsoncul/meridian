import type { ChangeStatus, LifecycleStatus } from '@/data/ui';

const lifecycleStyles: Record<LifecycleStatus, string> = {
  Draft: 'bg-slate-100 text-slate-600 border-slate-300',
  'In Review': 'bg-amber-50 text-amber-700 border-amber-300',
  Released: 'bg-emerald-50 text-emerald-700 border-emerald-300',
  Obsolete: 'bg-red-50 text-red-700 border-red-300',
};

const changeStyles: Record<ChangeStatus, string> = {
  Draft: 'bg-slate-100 text-slate-600 border-slate-300',
  'In Review': 'bg-amber-50 text-amber-700 border-amber-300',
  Closed: 'bg-sky-50 text-sky-700 border-sky-300',
  Implemented: 'bg-emerald-50 text-emerald-700 border-emerald-300',
};

export function StatusBadge({ status }: { status: LifecycleStatus }) {
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded border text-2xs font-medium whitespace-nowrap ${lifecycleStyles[status]}`}>
      {status}
    </span>
  );
}

export function ChangeBadge({ status }: { status: ChangeStatus }) {
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded border text-2xs font-medium whitespace-nowrap ${changeStyles[status]}`}>
      {status}
    </span>
  );
}

export function RevChip({ rev }: { rev: string }) {
  return (
    <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-800 text-white text-2xs font-mono font-semibold">
      Rev {rev}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const styles: Record<string, string> = {
    Low: 'bg-slate-100 text-slate-600 border-slate-300',
    Medium: 'bg-sky-50 text-sky-700 border-sky-300',
    High: 'bg-amber-50 text-amber-700 border-amber-300',
    Critical: 'bg-red-50 text-red-700 border-red-300',
  };
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded border text-2xs font-medium ${styles[priority]}`}>
      {priority}
    </span>
  );
}
