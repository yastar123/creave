import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";

import { getRouter } from "./router";
import { siteContentSchema } from "./lib/site-content-shared";
import { defaultCmsGlobals, type CmsGlobals, type CmsSection } from "./lib/cms-shared";
import { defaultSiteContent } from "./lib/studio-content";
import "./styles.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("The application root element is missing.");
}

const contentElement = document.getElementById("crevora-site-content");
const siteContent = contentElement?.textContent
  ? siteContentSchema.parse(JSON.parse(contentElement.textContent))
  : defaultSiteContent;
const cmsPageSectionsElement = document.getElementById("crevora-cms-page-sections");
const cmsPageSections = cmsPageSectionsElement?.textContent
  ? (JSON.parse(cmsPageSectionsElement.textContent) as Record<string, CmsSection[]>)
  : {};
const adminPathElement = document.getElementById("crevora-admin-path");
const adminPath = adminPathElement?.textContent
  ? (JSON.parse(adminPathElement.textContent) as string)
  : "/lumberjack";
const cmsGlobalsElement = document.getElementById("crevora-cms-globals");
const cmsGlobals = cmsGlobalsElement?.textContent
  ? (JSON.parse(cmsGlobalsElement.textContent) as CmsGlobals)
  : defaultCmsGlobals;
const router = getRouter(siteContent, undefined, cmsPageSections, adminPath, undefined, cmsGlobals);

void router.load().then(
  () => {
    hydrateRoot(
      rootElement,
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
      {
        onCaughtError: (error, info) => {
          console.error("[CREVORA] React caught a render error.", error, info.componentStack);
        },
        onUncaughtError: (error, info) => {
          console.error("[CREVORA] React encountered an uncaught render error.", error, info.componentStack);
        },
        onRecoverableError: (error, info) => {
          console.error("[CREVORA] React recovered from a hydration/render error.", error, info.componentStack);
        },
      },
    );
  },
  (error: unknown) => {
    console.error("The application could not load its initial route.", error);
    createRoot(rootElement).render(
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
    );
  },
);
