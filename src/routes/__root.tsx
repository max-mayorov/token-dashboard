import { createRootRouteWithContext, Link, Outlet } from '@tanstack/react-router';
import type { QueryClient } from '@tanstack/react-query';

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootLayout,
});

function RootLayout() {
  return (
    <div className="app">
      <nav className="nav">
        <h1>AI Token Dashboard</h1>
        <span className="spacer" />
        <Link to="/" className="link" activeProps={{ className: 'link active' }}>
          Dashboard
        </Link>
        <Link to="/connections" className="link" activeProps={{ className: 'link active' }}>
          Connections
        </Link>
      </nav>
      <Outlet />
    </div>
  );
}
