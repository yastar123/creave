import { describe, expect, it } from "vitest";

import { renderPage } from "@/entry-server";
import { defaultSiteContent, defaultWebsitePackages } from "@/lib/studio-content";
import type { SiteContent } from "@/lib/site-content-shared";

const packageRoutes = [
  "/social-media-management-namibia",
  "/web-solutions-namibia",
] as const;

describe("service package card layout", () => {
  it("renders the three default packages in the multi-column grid", async () => {
    for (const route of packageRoutes) {
      const page = await renderPage(route, defaultSiteContent);

      expect(page.markup).toContain('class="sm-package-grid"');
      expect(page.markup).not.toContain('class="sm-package-grid is-single"');
      expect(page.markup.match(/class="sm-package(?: is-featured)?\s*"/g)).toHaveLength(3);
    }
  });

  it("marks a single CMS package so it can fill the available grid width", async () => {
    const content = structuredClone(defaultSiteContent) as SiteContent;

    for (const route of packageRoutes) {
      const service = content.services.find((item) => item.to === route)!;
      service.packages = (
        route === "/web-solutions-namibia"
          ? defaultWebsitePackages
          : service.packages ?? []
      ).slice(0, 1);
      const page = await renderPage(route, content);

      expect(page.markup).toContain('class="sm-package-grid is-single"');
      expect(page.markup.match(/class="sm-package(?: is-featured)?\s*"/g)).toHaveLength(1);
    }
  });
});
