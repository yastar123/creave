import { describe, expect, it } from "vitest";

import { getCmsPageDefaultSections } from "@/lib/cms-page-defaults";
import { defaultSiteContent } from "@/lib/studio-content";
import { planBrandIdentityNameSync } from "../../scripts/sync-brand-identity-name";

describe("brand service name synchronization", () => {
  it("plans exact legacy-name changes across collection and page defaults without changing routes", () => {
    const pageSections = getCmsPageDefaultSections("brand-identity");
    const plan = planBrandIdentityNameSync(
      [
        {
          collection_key: "services",
          items: [{
            ...defaultSiteContent.services[1]!,
            title: "Brand Identity & Visual",
            short: "Brand Identity\n& Visual",
          }],
        },
        {
          collection_key: "projects",
          items: [{
            ...defaultSiteContent.projects[0]!,
            category: "Brand identity & visual",
            services: ["Brand Identity & Visual", "Packaging"],
          }],
        },
        {
          collection_key: "articles",
          items: [{
            ...defaultSiteContent.articles[2]!,
            related: { label: "Brand Identity & Visual", to: "/brand-identity-namibia" },
          }],
        },
      ],
      [{ page_id: "brand-identity", sections: pageSections }],
    );

    expect(plan.changes.length).toBeGreaterThan(0);
    expect(plan.collections.get("services")).toEqual([
      expect.objectContaining({
        to: "/brand-identity-namibia",
        title: "Visual Brand Identity",
        short: "Visual Brand Identity",
      }),
    ]);
    expect(plan.collections.get("projects")).toEqual([
      expect.objectContaining({
        category: "Visual Brand Identity",
        services: ["Visual Brand Identity", "Packaging"],
      }),
    ]);
    expect(plan.collections.get("articles")).toEqual([
      expect.objectContaining({
        related: { label: "Visual Brand Identity", to: "/brand-identity-namibia" },
      }),
    ]);
    expect(JSON.stringify(plan.pageSections)).toContain("VISUAL BRAND IDENTITY IN NAMIBIA");
    expect(JSON.stringify(plan.pageSections)).toContain('"headingStart":"Visual brand"');
    expect(JSON.stringify(plan.pageSections)).toContain('"headingAccent":"identity"');
    expect((plan.collections.get("services") as Array<{ to: string }>)[0]?.to)
      .toBe("/brand-identity-namibia");
  });

  it("preserves customized database names and unrelated service records", () => {
    const plan = planBrandIdentityNameSync(
      [{
        collection_key: "services",
        items: [
          { ...defaultSiteContent.services[1]!, title: "Custom service title", short: "Custom card name" },
          { ...defaultSiteContent.services[0]! },
        ],
      }],
      [{
        page_id: "brand-identity",
        sections: [{
          id: "hero",
          fields: {
            eyebrow: "CLIENT CUSTOM EYEBROW",
            headingStart: "Client's custom heading",
            headingAccent: "custom accent",
          },
        }],
      }],
    );

    expect(plan.changes).toEqual([]);
    expect(plan.collections.get("services")).toEqual([
      expect.objectContaining({ title: "Custom service title", short: "Custom card name" }),
      expect.objectContaining({ to: "/social-media-management-namibia" }),
    ]);
    expect(plan.warnings).toContain("The projects collection is missing; it was skipped.");
  });
});
