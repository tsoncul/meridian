import type { ReactNode } from 'react';

export function Panel({ title, right, children, className = '', pad = false }: {
  title?: string;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
  pad?: boolean;
}) {
  return (
    <section className={`bg-white border border-slate-200 rounded-lg shadow-panel flex flex-col min-h-0 ${className}`}>
      {title && (
        <header className="flex items-center justify-between gap-3 px-3.5 h-10 border-b border-slate-200 shrink-0">
          <h2 className="text-[12px] font-semibold text-slate-700 tracking-wide uppercase">{title}</h2>
          {right}
        </header>
      )}
      <div className={`min-h-0 ${pad ? 'p-3.5' : ''} flex-1 flex flex-col`}>{children}</div>
    </section>
  );
}

export function PanelLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="text-xs font-medium text-sky-700 hover:text-sky-900 hover:underline underline-offset-2 transition-colors"
    >
      {label}
    </button>
  );
}
