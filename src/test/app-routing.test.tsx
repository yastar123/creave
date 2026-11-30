import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { renderPage } from "@/entry-server";
import { getCmsPageDefaultSections } from "@/lib/cms-page-defaults";
import { defaultSiteContent } from "@/lib/studio-content";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient(), siteContent: defaultSiteContent } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches the administrator login route at /login", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient(), siteContent: defaultSiteContent } });

    const matches = router.matchRoutes("/login");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("server-renders direct routes with their page metadata", async () => {
    const page = await renderPage("/contact", defaultSiteContent);

    expect(page.markup).toContain("Let’s talk about");
    expect(page.head.meta).toContainEqual({
      title: "Let’s Talk About Your Brand — CREVORA",
    });
  });

  it("limits the Services page to the four service accordion items and a contact CTA", async () => {
    const page = await renderPage("/services", defaultSiteContent);

    expect(page.markup.match(/class="service-item\b/g)).toHaveLength(4);
    expect(page.markup).not.toContain('class="ss-section"');
    expect(page.markup).not.toContain('id="selected-work"');
    expect(page.markup).not.toContain('class="work-section');
    expect(page.markup).toContain('class="hv-home-contact hv-light"');
    expect(page.markup).toContain('href="/contact"');
    expect(page.markup).not.toMatch(/href="\/(?:work(?:\/|")|journal(?:\/|")|social-media-portfolio)/);
  });

  it("preserves the homepage hero copy and its existing CMS-capable media slot", async () => {
    const page = await renderPage("/", defaultSiteContent);

    expect(page.markup).toContain('id="hv-hero-title"');
    expect(page.markup).toContain("Building brands people trust, remember, and choose.");
    expect(page.markup).toContain("Social media &amp; high-conversion websites");
    expect(page.markup).toContain("We engineer high-performance social media strategies");
    expect(page.markup).toContain("class=\"hv-hero-cover\"");
  });

  it("renders one centered homepage contact CTA before the footer", async () => {
    const page = await renderPage("/", defaultSiteContent);
    const cta = page.markup.match(/<section class="hv-home-contact[^"]*"[^>]*>[\s\S]*?<\/section>/)?.[0];

    expect(cta).toContain("Have a project in mind?");
    expect(cta).toContain("Contact us");
    expect(cta.match(/<a\b/g)).toHaveLength(1);
  });

  it("renders code-built service artwork when brand and motion media fields are empty", async () => {
    const brandPage = await renderPage("/brand-identity-namibia", defaultSiteContent);
    const motionPage = await renderPage("/creative-visuals-motion-namibia", defaultSiteContent);

    expect(brandPage.markup).toContain('class="sv-main sv-art sv-art-identity"');
    expect(brandPage.markup).toContain("Logo marks");
    expect(brandPage.markup).toContain("#5346E8");
    expect(brandPage.markup).toContain("Grid &amp; spacing");
    expect(motionPage.markup).toContain('class="sv-main sv-art sv-art-motion"');
    expect(motionPage.markup).toContain('class="sv-motion-composition"');
    expect(motionPage.markup).toContain("EDIT TIMELINE");
    expect(motionPage.markup).toContain("16:9");
    expect(brandPage.markup).toContain('class="sv-section sv-identity" aria-hidden="true"');
    expect(motionPage.markup).toContain('class="sv-section sv-motion" aria-hidden="true"');
  });

  it("SSR omits disabled service sections and keeps one accessible h1 when only intro is enabled", async () => {
    const sections = getCmsPageDefaultSections("brand-identity")
      .map((section) => ({ ...section, enabled: section.id === "intro" }));
    const page = await renderPage("/brand-identity-namibia", defaultSiteContent, {
      "brand-identity": sections,
    });

    expect(page.markup).not.toContain('class="inner-hero"');
    expect(page.markup).not.toContain("sv-identity");
    expect(page.markup).toContain('data-section-id="intro"');
    expect(page.markup).not.toContain('data-section-id="approach"');
    expect(page.markup).toContain('class="visually-hidden"');
    expect(page.markup.match(/<h1\b/g)).toHaveLength(1);
    expect(page.markup).toContain("Brand identity &amp;");
    expect(page.markup).toContain("visual systems");
    expect(page.markup).toContain("for business.");
  });

  it("omits the About portfolio gallery and footer logo", async () => {
    const page = await renderPage("/about", defaultSiteContent);

    expect(page.markup).not.toContain("THE STUDIO, IN EXPERIMENTS");
    expect(page.markup).not.toContain("Room for the unexpected.");
    expect(page.markup).not.toContain("footer-brand-logo");
    expect(page.markup).not.toContain("footer-marquee");
  });

  it("keeps deferred homepage sections hidden while showing the contact CTA", async () => {
    const page = await renderPage("/", defaultSiteContent);

    for (const hiddenCopy of [
      "Professional experience with 10+ brands",
      "One studio — adapted to your business",
      "Real results, not just a portfolio.",
      "Different by design.",
      "Why CREVORA",
      "Good starts with a good conversation.",
      "Fresh perspectives.",
    ]) {
      expect(page.markup).not.toContain(hiddenCopy);
    }
    expect(page.markup).toContain("What we do");
    expect(page.markup).toContain("Have a project in mind?");
    expect(page.markup).toContain('href="/contact"');
    expect(page.markup).toContain('href="https://wa.me/');
    expect(page.markup).not.toContain('class="hv-hero-link"');
    expect(page.markup).not.toContain('href="/work/');
  });

  it("keeps hidden portfolio and journal routes noindex and without internal route links", async () => {
    const hiddenPaths = [
      "/work",
      `/work/${defaultSiteContent.projects[0]?.slug}`,
      "/social-media-portfolio",
      "/journal",
      `/journal/${defaultSiteContent.articles[0]?.slug}`,
    ];
    for (const path of hiddenPaths) {
      const page = await renderPage(path, defaultSiteContent);
      expect(page.head.meta).toContainEqual({
        name: "robots",
        content: "noindex, nofollow",
      });
      expect(page.markup).not.toMatch(/href="\/(?:work(?:\/|")|journal(?:\/|")|social-media-portfolio)/);
    }
  });

});
