import { describe, expect, it } from "vitest";

import { getCmsPageDefaultSections } from "@/lib/cms-page-defaults";
import {
  parseSocialMediaFaqs,
  serializeSocialMediaFaqs,
  socialMediaFaqs,
  webSolutionsFaqs,
} from "@/lib/social-media-faqs";

describe("social media FAQ CMS content", () => {
  it("seeds all existing FAQs into the editable page section", () => {
    const section = getCmsPageDefaultSections("social-media-management").find(
      (item) => item.id === "faq",
    );

    expect(section?.fields["items"]).toBe(serializeSocialMediaFaqs(socialMediaFaqs));
    expect(parseSocialMediaFaqs(section?.fields["items"] ?? "")).toHaveLength(
      socialMediaFaqs.length,
    );
  });

  it("parses edited questions and multiple answer paragraphs", () => {
    expect(parseSocialMediaFaqs("Can I change this? | Yes. | Add a second paragraph.")).toEqual([
      {
        q: "Can I change this?",
        paragraphs: ["Yes.", "Add a second paragraph."],
      },
    ]);
  });

  it("ignores incomplete FAQ lines rather than rendering broken records", () => {
    expect(
      parseSocialMediaFaqs("Missing answer\n | Blank question | Answer\nComplete? | Yes."),
    ).toEqual([{ q: "Complete?", paragraphs: ["Yes."] }]);
  });

  it("keeps all six legacy website FAQs on both service pages", () => {
    expect(socialMediaFaqs).toHaveLength(6);
    expect(webSolutionsFaqs).toHaveLength(6);
    expect(socialMediaFaqs[1]?.a).toContain("All you need to prepare is the location.");
    expect(socialMediaFaqs[4]?.a).toContain("70% deposit");
    expect(webSolutionsFaqs[1]?.a).toBe(
      "Yes. Every website project includes a post-launch priority support period to ensure everything runs smoothly after your site goes live.",
    );
    expect(webSolutionsFaqs[4]?.a).toContain("remaining balance handled according to the agreed timeline");
  });

  it("seeds the requested legacy hero and VAT copy into editable page defaults", () => {
    const socialSections = getCmsPageDefaultSections("social-media-management");
    const webSections = getCmsPageDefaultSections("web-solutions");
    const socialIntroEyebrow = socialSections.find((item) => item.id === "intro")?.fields["eyebrow"];
    const socialPackageCta = socialSections.find((item) => item.id === "packages")?.fields["buttonLabel"];
    const webIntroEyebrow = webSections.find((item) => item.id === "intro")?.fields["eyebrow"];
    const webPackageCta = webSections.find((item) => item.id === "packages")?.fields["buttonLabel"];

    expect(socialSections.find((item) => item.id === "hero")?.fields).toMatchObject({
      headingStart: "Social Media Management Services in Namibia",
      buttonLabel: "Request Private Discussion",
    });
    expect(socialIntroEyebrow).toBe("CREVORA - STRATEGIC CREATIVE AGENCY");
    expect(socialSections.find((item) => item.id === "packages")?.fields["body"]).toContain(
      "All Plans Exclude VAT",
    );
    expect(socialPackageCta).toBe("Request Private Discussion");

    expect(webSections.find((item) => item.id === "hero")?.fields).toMatchObject({
      headingStart: "Business Website Design & Development in Namibia",
      buttonLabel: "Request Private Discussion",
    });
    expect(webIntroEyebrow).toBe("CREVORA - STRATEGIC CREATIVE AGENCY");
    expect(webSections.find((item) => item.id === "packages")?.fields["body"]).toContain(
      "All Plans Exclude VAT",
    );
    expect(webPackageCta).toBe("Request Private Discussion");
  });
});
