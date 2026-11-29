import { describe, expect, it } from "vitest";

import { getCmsPageDefaultSections } from "@/lib/cms-page-defaults";
import { defaultSiteContent, defaultWebsitePackages } from "@/lib/studio-content";
import { planLegacyServiceCopySync } from "../../scripts/sync-legacy-service-copy";

describe("legacy service copy sync plan", () => {
  it("plans only requested service text changes and keeps unrelated custom fields", () => {
    const items = structuredClone(defaultSiteContent.services);
    const social = items.find((item) => item.to === "/social-media-management-namibia")!;
    const socialGold = social.packages!.find((pkg) => pkg.name === "Gold Growth")!;
    socialGold.features = ["Legacy Gold feature"];
    (social.packages as unknown[]).push(
      { name: "Custom Add-on", features: ["Approved custom item"] },
      "Legacy malformed entry",
    );
    const socialRecord = social as typeof social & { customNote?: string };
    socialRecord.customNote = "Keep this field";

    const web = items.find((item) => item.to === "/web-solutions-namibia")!;
    const webRecord = web as typeof web & { packages: typeof defaultWebsitePackages };
    webRecord.packages = [
      { ...defaultWebsitePackages[1]!, price: "N$ 18 900", badge: "Old badge" },
    ];

    const socialSections = getCmsPageDefaultSections("social-media-management");
    const socialFaq = socialSections.find((section) => section.id === "faq")!;
    socialFaq.fields["items"] = "Outdated FAQ|Outdated answer";
    socialFaq.fields["customEditorNote"] = "Keep page field";
    const aboutSections = getCmsPageDefaultSections("about");
    aboutSections.find((section) => section.id === "intro")!.fields["paragraph4"] =
      "Old closing copy.";
    aboutSections.find((section) => section.id === "direction")!.fields["headlineStart"] =
      "Old About heading.";

    const plan = planLegacyServiceCopySync(items, [
      { page_id: "social-media-management", sections: socialSections },
      { page_id: "web-solutions", sections: getCmsPageDefaultSections("web-solutions") },
      { page_id: "about", sections: aboutSections },
    ]);

    const nextSocial = (plan.collectionItems as typeof items).find(
      (item) => item.to === "/social-media-management-namibia",
    )!;
    expect(nextSocial.packages?.find((pkg) => pkg.name === "Gold Growth")?.features).toHaveLength(13);
    const nextWeb = (plan.collectionItems as typeof items).find(
      (item) => item.to === "/web-solutions-namibia",
    )!;
    expect(nextWeb.packages?.find((pkg) => pkg.name === "Gold Growth")).toMatchObject({
      price: "N$ 18900",
      badge: "MOST POPULAR",
    });
    expect(nextSocial.packages).toContainEqual({
      name: "Custom Add-on",
      features: ["Approved custom item"],
    });
    expect(nextSocial.packages).toContain("Legacy malformed entry");
    expect((nextSocial as typeof nextSocial & { customNote?: string }).customNote).toBe(
      "Keep this field",
    );
    expect(
      plan.pageUpdates
        .find((page) => page.pageId === "social-media-management")
        ?.sections as typeof socialSections,
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "faq",
          fields: expect.objectContaining({
            items: getCmsPageDefaultSections("social-media-management").find(
              (section) => section.id === "faq",
            )?.fields["items"],
            customEditorNote: "Keep page field",
          }),
        }),
      ]),
    );
    expect(plan.changes.some((change) => change.path.includes("services["))).toBe(true);
    expect(
      plan.pageUpdates
        .find((page) => page.pageId === "about")
        ?.sections as typeof aboutSections,
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "intro",
          fields: expect.objectContaining({
            paragraph4: "We don’t build content for attention. We build content for trust, recall, and long-term growth.",
          }),
        }),
        expect.objectContaining({
          id: "direction",
          fields: expect.objectContaining({
            headlineStart: "Ready to Build Authority, Not Just Attention?",
          }),
        }),
      ]),
    );
    expect(plan.warnings).toEqual([]);
  });

  it("produces no changes when database content already matches the code defaults", () => {
    const services = structuredClone(defaultSiteContent.services);
    services.find((item) => item.to === "/web-solutions-namibia")!.packages =
      structuredClone(defaultWebsitePackages);
    const plan = planLegacyServiceCopySync(services, [
      { page_id: "social-media-management", sections: getCmsPageDefaultSections("social-media-management") },
      { page_id: "web-solutions", sections: getCmsPageDefaultSections("web-solutions") },
      { page_id: "about", sections: getCmsPageDefaultSections("about") },
    ]);

    expect(plan.changes).toEqual([]);
    expect(plan.pageUpdates).toEqual([]);
  });

  it("replaces the legacy Social Media 360° override with the three approved packages", () => {
    const services = structuredClone(defaultSiteContent.services);
    services.find((item) => item.to === "/social-media-management-namibia")!.packages = [
      {
        name: "Social Media 360°",
        price: "Price on request",
        period: "monthly",
        description: "Legacy package copy",
        features: ["Legacy feature"],
      },
    ];
    services.find((item) => item.to === "/web-solutions-namibia")!.packages =
      structuredClone(defaultWebsitePackages);

    const plan = planLegacyServiceCopySync(services, [
      {
        page_id: "social-media-management",
        sections: getCmsPageDefaultSections("social-media-management"),
      },
      {
        page_id: "web-solutions",
        sections: getCmsPageDefaultSections("web-solutions"),
      },
      { page_id: "about", sections: getCmsPageDefaultSections("about") },
    ], {
      includePageCopy: false,
      servicePaths: ["/social-media-management-namibia"],
    });

    const social = (plan.collectionItems as typeof services).find(
      (item) => item.to === "/social-media-management-namibia",
    )!;
    expect(social.packages?.map((pkg) => pkg.name)).toEqual([
      "Silver Foundation",
      "Gold Growth",
      "Platinum Transformation",
    ]);
    expect(social.packages?.flatMap((pkg) => pkg.features)).not.toContain("Legacy feature");
    expect(plan.changes).toContainEqual({
      path: "services[/social-media-management-namibia].packages[Social Media 360°]",
      before: expect.objectContaining({ price: "Price on request" }),
      after: null,
    });
    expect(plan.changes.every((change) => change.path.includes("/social-media-management-namibia"))).toBe(true);
    expect(plan.pageUpdates).toEqual([]);
    expect(plan.warnings).toEqual([]);
  });
});
