import { Sidebar, TopBar } from '@/components/shell/Shell';
import { Breadcrumbs } from '@/components/shell/Breadcrumbs';
import { SystemsView } from '@/views/SystemsView';
import { SystemView } from '@/views/SystemView';
import { PhysicalCiView } from '@/views/PhysicalCiView';
import { LogicalCiView } from '@/views/LogicalCiView';
import { CoverageView } from '@/views/CoverageView';
import { ChangesView, DocumentsView } from '@/views/ProcessViews';
import { ChangeDetailView } from '@/views/ChangeDetailView';
import { FunctionalTreeView } from '@/views/FunctionalTreeView';
import { useApp } from '@/state/appStore';

export default function App() {
  const route = useApp((s) => s.route);

  return (
    <div className="h-screen flex overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar />
        <Breadcrumbs />
        <main className="flex-1 min-h-0 overflow-hidden">
          {route.view === 'systems' && <SystemsView />}
          {route.view === 'system' && route.systemId && <SystemView systemId={route.systemId} />}
          {route.view === 'functionalTree' && route.systemId && <FunctionalTreeView systemId={route.systemId} />}
          {route.view === 'physicalCi' && route.systemId && route.ciId && (
            <PhysicalCiView systemId={route.systemId} ciId={route.ciId} />
          )}
          {route.view === 'logicalCi' && route.systemId && route.ciId && (
            <LogicalCiView systemId={route.systemId} ciId={route.ciId} />
          )}
          {route.view === 'coverage' && <CoverageView systemId={route.systemId} />}
          {route.view === 'changes' && <ChangesView />}
          {route.view === 'changeDetail' && route.changeId && <ChangeDetailView changeId={route.changeId} />}
          {route.view === 'documents' && <DocumentsView />}
        </main>
      </div>
    </div>
  );
}
