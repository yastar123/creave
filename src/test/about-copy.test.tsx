import { describe, expect, it } from "vitest";

import { renderPage } from "@/entry-server";
import { defaultSiteContent } from "@/lib/studio-content";

describe("About legacy copy", () => {
  it("renders the source heading and keeps the portfolio galleries hidden", async () => {
    const page = await renderPage("/about", defaultSiteContent);

    expect(page.markup).toContain("Building Brands");
    expect(page.markup).toContain("People Trust,");
    expect(page.markup).toContain("Remember, and Choose");
    expect(page.markup).toContain("Ready to Build Authority, Not Just Attention?");
    expect(page.markup).toContain("Start a Private Discussion");
    const closingCopy = "We don’t build content for attention. We build content for trust, recall, and long-term growth.";
    expect(page.markup).toContain(closingCopy);
    expect(page.markup).toContain("Our Direction");
    expect(page.markup).toContain("Our Focus");
    expect(page.markup).toContain("Collaborate with Us");
    expect(page.markup.indexOf(closingCopy)).toBeLessThan(
      page.markup.indexOf("Ready to Build Authority, Not Just Attention?"),
    );
    expect(page.markup).not.toContain("THE STUDIO, IN EXPERIMENTS");
    expect(page.markup).not.toContain("slide1.jpg");
  });
});
