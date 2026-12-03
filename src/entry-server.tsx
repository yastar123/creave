import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { RouterProvider } from "@tanstack/react-router";

import { getRouter } from "./router";
import { defaultSiteContent } from "./lib/studio-content";
import { defaultCmsGlobals, type CmsGlobals, type CmsSection } from "./lib/cms-shared";
import type { SiteContent } from "./lib/site-content-shared";

export { defaultSiteContent };

type RouteMetaEntry = {
  title?: string;
  name?: string;
  property?: string;
  content?: string;
};

type RouteScriptEntry = {
  type?: string;
  children?: string;
};

export type RenderedPage = {
  markup: string;
  siteContent: SiteContent;
  cmsPageSections: Record<string, CmsSection[]>;
  cmsGlobals: CmsGlobals;
  adminPath: string;
  status: number;
  head: {
    meta: RouteMetaEntry[];
    scripts: RouteScriptEntry[];
  };
};

export async function renderPage(
  url: string,
  siteContent: SiteContent,
  cmsPageSections: Record<string, CmsSection[]> = {},
  adminPath = "/lumberjack",
  maintenanceEnabled?: boolean,
  cmsGlobals?: CmsGlobals,
): Promise<RenderedPage> {
  const router = getRouter(siteContent, url, cmsPageSections, adminPath, maintenanceEnabled, cmsGlobals);
  await router.load();

  const currentMatch = router.state.matches.at(-1);
  const route = (currentMatch ? router.routesById[currentMatch.routeId] : undefined) as unknown as {
    options?: {
      head?: (context: { loaderData: unknown }) => {
        meta?: RouteMetaEntry[];
        scripts?: RouteScriptEntry[];
      };
    };
  };
  const routeHead = route.options?.head?.({ loaderData: currentMatch?.loaderData });

  return {
    markup: renderToString(createElement(RouterProvider, { router })),
    siteContent,
    cmsPageSections,
    cmsGlobals: cmsGlobals ?? defaultCmsGlobals,
    adminPath,
    status: (() => {
      const pathname = new URL(url, "http://localhost").pathname;
      if (["/admin", "/login", "/sign-in"].includes(pathname)) return 404;
      if (currentMatch?.routeId === "/$" && pathname !== adminPath) return 404;
      if (pathname === "/maintenance" && maintenanceEnabled !== true) return 404;
      return 200;
    })(),
    head: {
      meta: routeHead?.meta ?? [],
      scripts: routeHead?.scripts ?? [],
    },
  };
}
