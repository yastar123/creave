import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { cmsPages, type CmsGlobals, type CmsSection } from "./lib/cms-shared";
import type { SiteContent } from "./lib/site-content-shared";

export const getRouter = (
  siteContent: SiteContent,
  initialUrl?: string,
  cmsPageSections: Record<string, CmsSection[]> = {},
  adminPath = "/lumberjack",
  maintenanceEnabled?: boolean,
  initialCmsGlobals?: CmsGlobals,
) => {
  const queryClient = new QueryClient();
  for (const [pageId, sections] of Object.entries(cmsPageSections)) {
    const page = cmsPages.find((item) => item.id === pageId);
    if (!page) continue;
    queryClient.setQueryData(["cms", "public", pageId], {
      page: { ...page, isCustom: false },
      sections,
    });
  }
  const history = initialUrl ? createMemoryHistory({ initialEntries: [initialUrl] }) : undefined;

  const router = createRouter({
    routeTree,
    context: { queryClient, siteContent, adminPath, maintenanceEnabled, initialCmsGlobals },
    ...(history ? { history } : {}),
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
  });

  // This app uses a custom SSR entry point, so it does not install the router's
  // generated hydration manifest. Keep RouterProvider in SSR mode on the client
  // so it renders the same match tree instead of adding a client-only Suspense
  // boundary during hydration.
  router.ssr = { manifest: undefined };

  return router;
};

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
