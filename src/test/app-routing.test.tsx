import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { renderPage } from "@/entry-server";
import { getCmsPageDefaultSections } from "@/lib/cms-page-defaults";
import { defaultCmsGlobals } from "@/lib/cms-shared";
import { defaultSiteContent } from "@/lib/studio-content";

function getH1Text(markup: string) {
  const heading = markup.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1];
  if (!heading) throw new Error("Expected an h1 in server-rendered page markup.");
  return heading
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getFirstH2Text(markup: string) {
  const heading = markup.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/)?.[1];
  if (!heading) throw new Error("Expected an h2 in server-rendered page markup.");
  return heading
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({
      routeTree,
      context: {
        queryClient: new QueryClient(),
        siteContent: defaultSiteContent,
        adminPath: "/lumberjack",
      },
    });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("uses the service title in menus and service lists and the short name on homepage cards", async () => {
    const content = structuredClone(defaultSiteContent);
    const brandService = content.services.find((service) => service.to === "/brand-identity-namibia")!;
    brandService.title = "Brand Name in Menus";
    brandService.short = "Brand Card\nName";

    const home = await renderPage("/", content);
    const servicesPage = await renderPage("/services", content);

    expect(home.markup).toContain("Brand Name in Menus");
    expect(home.markup).toContain(">Brand Card</span>");
    expect(home.markup).toContain(">Name</span>");
    expect(servicesPage.markup).toContain("Brand Name in Menus");
    expect(servicesPage.markup).toContain("/brand-identity-namibia");
  });

  it("falls back to the service title when the homepage card name is empty", async () => {
    const content = structuredClone(defaultSiteContent);
    const brandService = content.services.find((service) => service.to === "/brand-identity-namibia")!;
    brandService.short = "";

    const page = await renderPage("/", content);

    expect(page.markup).toContain(">Visual Brand Identity</span>");
  });

  it("does not match legacy administrator routes", () => {
    const router = createRouter({
      routeTree,
      context: {
        queryClient: new QueryClient(),
        siteContent: defaultSiteContent,
        adminPath: "/lumberjack",
      },
    });
    for (const legacyPath of ["/admin", "/login", "/sign-in"]) {
      expect(router.matchRoutes(legacyPath).at(-1)?.routeId).not.toBe("/admin");
      expect(router.matchRoutes(legacyPath).at(-1)?.routeId).toBe("/$");
    }
  });

  it("matches an alternate admin path with the splat route", () => {
    const router = createRouter({
      routeTree,
      context: {
        queryClient: new QueryClient(),
        siteContent: defaultSiteContent,
        adminPath: "/studio-portal",
      },
    });

    expect(router.matchRoutes("/studio-portal").at(-1)?.routeId).toBe("/$");
  });

  it("server-renders the admin screen at its configured path", async () => {
    const page = await renderPage("/studio-portal", defaultSiteContent, {}, "/studio-portal");

    expect(page.markup).toContain("Checking your access");
    expect(page.markup).not.toContain("Error 404");
    expect(page.status).toBe(200);
  });

  it("returns a 404 status for legacy admin routes in SSR", async () => {
    for (const legacyPath of ["/admin", "/login", "/sign-in"]) {
      const page = await renderPage(legacyPath, defaultSiteContent, {}, "/lumberjack");
      expect(page.status).toBe(404);
      expect(page.markup).not.toContain("Checking your access");
    }
  });

  it("server-renders direct routes with their page metadata", async () => {
    const page = await renderPage("/contact", defaultSiteContent);

    expect(page.markup).toContain("Let’s talk about");
    expect(page.head.meta).toContainEqual({
      title: "Let’s Talk About Your Brand — CREVORA",
    });
  });

  it("returns a plain 404 for maintenance by default and noindex when explicitly enabled", async () => {
    const disabled = await renderPage("/maintenance", defaultSiteContent, {}, "/lumberjack", false);
    const unknown = await renderPage("/this-route-does-not-exist", defaultSiteContent);
    expect(disabled.status).toBe(404);
    expect(disabled.markup).toContain("This page took a different direction.");
    expect(disabled.markup).toContain("The page you’re looking for doesn’t exist or has moved.");
    expect(disabled.markup).not.toContain("We’re refining a few details.");
    expect(unknown.status).toBe(404);
    expect(disabled.head.meta).not.toContainEqual({
      name: "robots",
      content: "noindex, nofollow",
    });

    const enabled = await renderPage("/maintenance", defaultSiteContent, {}, "/lumberjack", true);
    expect(enabled.status).toBe(200);
    expect(enabled.head.meta).toContainEqual({
      name: "robots",
      content: "noindex, nofollow",
    });
    expect(enabled.markup).toContain("We’re refining a few details.");
  });

  it("limits the Services page to four showcase cards and a contact CTA", async () => {
    const page = await renderPage("/services", defaultSiteContent);

    expect(page.markup.match(/class="ss-card ss-card-/g)).toHaveLength(4);
    expect(page.markup).not.toContain('class="service-item');
    expect(page.markup).not.toContain('id="selected-work"');
    expect(page.markup).not.toContain('class="work-section');
    expect(page.markup).toContain('class="hv-home-contact hv-light"');
    expect(page.markup).toContain('href="/contact"');
    expect(page.markup).not.toMatch(
      /href="\/(?:work(?:\/|")|journal(?:\/|")|social-media-portfolio)/,
    );
  });

  it("preserves the homepage hero copy and its existing CMS-capable media slot", async () => {
    const page = await renderPage("/", defaultSiteContent);

    expect(page.markup).toContain('id="hv-hero-title"');
    expect(page.markup).toContain("Building brands people trust, remember, and choose.");
    expect(page.markup).toContain("Social media &amp; high-conversion websites");
    expect(page.markup).toContain("We engineer high-performance social media strategies");
    expect(page.markup).toContain('class="hv-hero-cover"');
  });

  it("preserves the exact h1 copy on every homepage and inner-page hero", async () => {
    const expectedHeadings = new Map([
      ["/", "Building brands people trust, remember, and choose."],
      ["/services", "Your brand. Its next chapter."],
      ["/about", "Building Brands People Trust, Remember, and Choose"],
      ["/contact", "Let’s talk about your brand."],
      ["/social-media-management-namibia", "Social Media Management Services in Namibia"],
      ["/brand-identity-namibia", "Visual brand identity for business."],
      [
        "/creative-visuals-motion-namibia",
        "Creative visuals & motion that communicate, not just decorate.",
      ],
      ["/web-solutions-namibia", "Business Website Design & Development in Namibia"],
    ]);

    for (const [route, expected] of expectedHeadings) {
      const page = await renderPage(route, defaultSiteContent);
      expect(page.markup.match(/<h1\b/g), route).toHaveLength(1);
      expect(getH1Text(page.markup), route).toBe(expected);
    }
  });

  it("server-renders CMS preloader copy and applies defaults to empty settings", async () => {
    const cmsGlobals = structuredClone(defaultCmsGlobals);
    cmsGlobals.settings.loaderLabelLeft = "A client-specific loader label";
    cmsGlobals.settings.loaderLabelRight = "Client location";
    cmsGlobals.settings.loaderWordStart = "Create";
    cmsGlobals.settings.loaderWordAccent = "with";
    cmsGlobals.settings.loaderWordEnd = "purpose.";

    const customized = await renderPage("/", defaultSiteContent, {}, "/lumberjack", undefined, cmsGlobals);
    expect(customized.markup).toContain("A client-specific loader label");
    expect(customized.markup).toContain("Client location");
    expect(customized.markup).toContain("<span>Create</span> <em>with</em> <span>purpose.</span>");

    const empty = structuredClone(defaultCmsGlobals);
    for (const key of ["loaderLabelLeft", "loaderLabelRight", "loaderWordStart", "loaderWordAccent", "loaderWordEnd"]) {
      empty.settings[key] = "";
    }
    const fallback = await renderPage("/", defaultSiteContent, {}, "/lumberjack", undefined, empty);
    expect(fallback.markup).toContain("Social Media Marketing Agency");
    expect(fallback.markup).toContain("Windhoek — NA");
    expect(fallback.markup).toContain("<span>Make</span> <em>them</em> <span>stop.</span>");
  });

  it("allows CMS heading connectors and accents to be cleared without restoring markup defaults", async () => {
    const creativeDefaults = getCmsPageDefaultSections("creative-visuals");
    const creativePackages = creativeDefaults.find((section) => section.id === "packages")!;
    const creative = await renderPage("/creative-visuals-motion-namibia", defaultSiteContent, {
      "creative-visuals": [{
        ...creativePackages,
        fields: {
          ...creativePackages.fields,
          headingStart: "Creative built around",
          headingEnd: "your message.",
        },
      }],
    });
    expect(getFirstH2Text(creative.markup)).toBe("Creative built around your message.");

    const emptyAccent = await renderPage("/creative-visuals-motion-namibia", defaultSiteContent, {
      "creative-visuals": [{
        ...creativePackages,
        fields: {
          ...creativePackages.fields,
          headingStart: "Creative built around",
          headingEnd: "",
        },
      }],
    });
    const emptyAccentHeading = emptyAccent.markup.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/)?.[1] ?? "";
    expect(getFirstH2Text(emptyAccent.markup)).toBe("Creative built around");
    expect(emptyAccentHeading).not.toContain("<span");

    const brandDefaults = getCmsPageDefaultSections("brand-identity");
    const coverage = brandDefaults.find((section) => section.id === "coverage")!;
    const brand = await renderPage("/brand-identity-namibia", defaultSiteContent, {
      "brand-identity": [{
        ...coverage,
        fields: {
          ...coverage.fields,
          headingStart: "Everything your brand",
          headingMiddle: "",
          headingAccent: "needs to stand out.",
        },
      }],
    });
    expect(getFirstH2Text(brand.markup)).toBe("Everything your brand needs to stand out.");
    const brandHeadingMarkup = brand.markup.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/)?.[1] ?? "";
    expect(brandHeadingMarkup).not.toMatch(/<br\/>\s+<span/);
    expect(brandHeadingMarkup).not.toContain("<span></span>");

    const defaults = await renderPage("/brand-identity-namibia", defaultSiteContent);
    expect(getFirstH2Text(defaults.markup)).toBe("Built around your goals.");
  });

  it("renders one centered homepage contact CTA before the footer", async () => {
    const page = await renderPage("/", defaultSiteContent);
    const cta = page.markup.match(
      /<section class="hv-home-contact[^"]*"[^>]*>[\s\S]*?<\/section>/,
    )?.[0];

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
    const sections = getCmsPageDefaultSections("brand-identity").map((section) => ({
      ...section,
      enabled: section.id === "intro",
    }));
    const page = await renderPage("/brand-identity-namibia", defaultSiteContent, {
      "brand-identity": sections,
    });

    expect(page.markup).not.toContain('class="inner-hero"');
    expect(page.markup).not.toContain("sv-identity");
    expect(page.markup).toContain('data-section-id="intro"');
    expect(page.markup).not.toContain('data-section-id="approach"');
    expect(page.markup).toContain('class="visually-hidden"');
    expect(page.markup.match(/<h1\b/g)).toHaveLength(1);
    expect(page.markup).toContain("Visual brand");
    expect(page.markup).toContain("identity");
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
      expect(page.markup).not.toMatch(
        /href="\/(?:work(?:\/|")|journal(?:\/|")|social-media-portfolio)/,
      );
    }
  });
});
