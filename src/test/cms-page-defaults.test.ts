import { describe, expect, it } from "vitest";

import { getCmsPageDefaultSections, mergeCmsPageSections } from "@/lib/cms-page-defaults";
import { findEmptyCmsPageFields } from "../../scripts/list-empty-cms-page-fields";

describe("CMS built-in page section merging", () => {
  it("keeps built-in defaults enabled when stored sections have no enabled field", () => {
    const savedHero = {
      id: "hero",
      type: "hero" as const,
      title: "Saved hero",
      fields: { body: "Saved copy" },
    };

    const sections = mergeCmsPageSections("brand-identity", [savedHero]);

    expect(sections.find((section) => section.id === "hero")).toMatchObject({
      enabled: true,
      title: "Saved hero",
      fields: { body: "Saved copy" },
    });
    expect(sections.every((section) => section.enabled)).toBe(true);
  });

  it("preserves explicit disabled values when merging stored sections with defaults", () => {
    const defaults = getCmsPageDefaultSections("brand-identity");
    const sections = mergeCmsPageSections(
      "brand-identity",
      defaults.map((section) => ({ ...section, enabled: section.id !== "visual" })),
    );

    expect(sections.find((section) => section.id === "visual")?.enabled).toBe(false);
    expect(sections.find((section) => section.id === "intro")?.enabled).toBe(true);
  });

  it("reports stored empty CMS fields read-only by page, section, and field", () => {
    expect(findEmptyCmsPageFields([
      {
        page_id: "brand-identity",
        sections: [
          { id: "coverage", fields: { headingMiddle: "", headingAccent: "goals." } },
          { id: "hero", fields: { headingAccent: "" } },
        ],
      },
    ])).toEqual([
      { pageId: "brand-identity", sectionId: "coverage", field: "headingMiddle" },
      { pageId: "brand-identity", sectionId: "hero", field: "headingAccent" },
    ]);
  });
});
