import { Link, createFileRoute, useRouterState } from "@tanstack/react-router";

import { AdminPage } from "@/components/auth-page";

export const Route = createFileRoute("/$")({
  component: CatchAllPage,
});

function CatchAllPage() {
  const { adminPath } = Route.useRouteContext();
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  if (pathname === adminPath) {
    return (
      <>
        <meta name="robots" content="noindex, nofollow" />
        <title>CREVORA CMS — Private Admin</title>
        <AdminPage />
      </>
    );
  }

  return (
    <main className="status-page">
      <span className="eyebrow">Error 404</span>
      <h1>This page took a different direction.</h1>
      <p>
        The page you’re looking for doesn’t exist or has moved. Here are a few good places to start
        instead.
      </p>
      <nav className="status-links" aria-label="Helpful links">
        <Link to="/">Home</Link>
        <Link to="/services">Services</Link>
        <Link to="/about">About</Link>
      </nav>
      <Link to="/contact" className="status-cta">
        Start a conversation
      </Link>
    </main>
  );
}
