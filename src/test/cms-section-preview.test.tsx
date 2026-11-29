import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CmsSectionPreview } from "@/components/cms-sections";
import type { CmsSection } from "@/lib/cms-shared";

function sectionWithLink(link: string): CmsSection {
  return {
    id: "cta",
    type: "cta",
    title: "Call to action",
    enabled: true,
    fields: { buttonLabel: "Open page", link },
  };
}

describe("CMS section preview links", () => {
  it.each(["/work", "/work/example", "/journal", "/journal/example", "/social-media-portfolio"])(
    "does not render a link to hidden route %s",
    (link) => {
      render(<CmsSectionPreview section={sectionWithLink(link)} />);

      expect(screen.queryByRole("link", { name: "Open page" })).not.toBeInTheDocument();
    },
  );

  it("filters absolute links to hidden CREVORA routes but keeps other external links", () => {
    const { rerender } = render(
      <CmsSectionPreview section={sectionWithLink("https://crevora.co/journal")} />,
    );
    expect(screen.queryByRole("link", { name: "Open page" })).not.toBeInTheDocument();

    rerender(<CmsSectionPreview section={sectionWithLink("https://example.com/journal")} />);
    expect(screen.getByRole("link", { name: "Open page" })).toHaveAttribute(
      "href",
      "https://example.com/journal",
    );
  });
});
