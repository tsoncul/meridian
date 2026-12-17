import type { AttributeGroup } from '@/data/ui';

export function AttrGrid({ groups }: { groups: AttributeGroup[] }) {
  if (groups.length === 0) {
    return <p className="text-xs text-slate-400 italic p-3">No attributes recorded.</p>;
  }
  return (
    <div className="divide-y divide-slate-100">
      {groups.map((g) => (
        <div key={g.group} className="grid grid-cols-[110px_1fr] gap-3 px-3 py-2">
          <div className="text-2xs font-semibold uppercase tracking-wide text-slate-400 pt-0.5">{g.group}</div>
          <dl className="grid grid-cols-[minmax(0,140px)_1fr] gap-x-3 gap-y-1">
            {g.fields.map((f) => (
              <div key={f.label} className="contents">
                <dt className="text-xs text-slate-500">{f.label}</dt>
                <dd className="text-xs text-slate-800 font-medium">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}
