import { createHmac } from "node:crypto";
import express from "express";
import { createServer, type Server } from "node:http";
import type { Pool } from "pg";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { defaultSiteContent, defaultWebsitePackages } from "@/lib/studio-content";
import type { SiteContent } from "@/lib/site-content-shared";
import { initializeSiteContent, registerCmsRoutes } from "../../server/cms";

const testAdminEmail = "admin@example.test";
const testSessionSecret = "test-only-cms-collection-session-secret";
const originalAdminEmail = process.env["CMS_ADMIN_EMAIL"];
const originalSessionSecret = process.env["SESSION_SECRET"];

function makeAdminCookie() {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({
    sub: testAdminEmail,
    email: testAdminEmail,
    iat: now,
    exp: now + 300,
    version: 0,
    iss: "crevora-admin",
    aud: "crevora-cms",
  })).toString("base64url");
  const signingContent = `${header}.${payload}`;
  const signature = createHmac("sha256", testSessionSecret).update(signingContent).digest("base64url");
  return `crevora_admin_session=${signingContent}.${signature}`;
}

describe("CMS collection API", () => {
  let server: Server;
  let origin: string;
  let storedContent: SiteContent;

  beforeEach(async () => {
    process.env["CMS_ADMIN_EMAIL"] = testAdminEmail;
    process.env["SESSION_SECRET"] = testSessionSecret;
    storedContent = JSON.parse(JSON.stringify(defaultSiteContent)) as SiteContent;

    const fakePool = {
      query: async (sql: string, values?: unknown[]) => {
        if (sql.includes("SELECT password_hash, session_version FROM public.cms_admins")) {
          return { rows: [{ password_hash: null, session_version: 0 }] };
        }
        if (sql.includes("SELECT collection_key, items")) {
          return {
            rows: Object.entries(storedContent).map(([collection_key, items]) => ({
              collection_key,
              items,
            })),
          };
        }
        if (sql.includes("INSERT INTO public.cms_content_collections")) {
          const key = String(values?.[0] ?? "");
          const items = JSON.parse(String(values?.[1] ?? "[]")) as unknown[];
          storedContent = { ...storedContent, [key]: items } as SiteContent;
          return { rows: [] };
        }
        return { rows: [] };
      },
    } as unknown as Pool;

    const app = express();
    app.use(express.json());
    registerCmsRoutes(app, fakePool);
    server = createServer(app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("The CMS test server did not start.");
    origin = `http://127.0.0.1:${address.port}`;
  });

  afterEach(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    if (originalAdminEmail === undefined) delete process.env["CMS_ADMIN_EMAIL"];
    else process.env["CMS_ADMIN_EMAIL"] = originalAdminEmail;
    if (originalSessionSecret === undefined) delete process.env["SESSION_SECRET"];
    else process.env["SESSION_SECRET"] = originalSessionSecret;
  });

  it("protects admin reads and saves valid collection changes in PostgreSQL", async () => {
    const denied = await fetch(`${origin}/api/cms/admin/collections`);
    expect(denied.status).toBe(401);

    const headers = { Cookie: makeAdminCookie(), "Content-Type": "application/json" };
    const read = await fetch(`${origin}/api/cms/admin/collections`, { headers });
    expect(read.status).toBe(200);
    const initial = await read.json() as { content: SiteContent };
    expect(initial.content.articles).toHaveLength(defaultSiteContent.articles.length);

    const nextServices = defaultSiteContent.services.slice(0, -1).map((service, index) =>
      index === 0 ? { ...service, menuNote: "Saved from the admin API" } : service,
    );
    const saved = await fetch(`${origin}/api/cms/admin/collections/services`, {
      method: "PUT",
      headers,
      body: JSON.stringify({ items: nextServices }),
    });
    expect(saved.status).toBe(200);
    expect(storedContent.services).toHaveLength(defaultSiteContent.services.length - 1);
    expect(storedContent.services[0]?.menuNote).toBe("Saved from the admin API");
  });

  it("allows a blank homepage-card name, falls back to title, and preserves the service route", async () => {
    const headers = { Cookie: makeAdminCookie(), "Content-Type": "application/json" };
    const services = structuredClone(defaultSiteContent.services);
    const brand = services.find((service) => service.to === "/brand-identity-namibia")!;
    brand.title = "Visual Brand Identity";
    brand.short = "";

    const saved = await fetch(`${origin}/api/cms/admin/collections/services`, {
      method: "PUT",
      headers,
      body: JSON.stringify({ items: services }),
    });

    expect(saved.status).toBe(200);
    expect(storedContent.services.find((service) => service.to === "/brand-identity-namibia"))
      .toMatchObject({ title: "Visual Brand Identity", short: "", to: "/brand-identity-namibia" });
    const publicResponse = await fetch(`${origin}/api/cms/public-collections`);
    const publicContent = await publicResponse.json() as { content: SiteContent };
    expect(publicContent.content.services.find((service) => service.to === "/brand-identity-namibia"))
      .toMatchObject({ title: "Visual Brand Identity", short: "", to: "/brand-identity-namibia" });
  });

  it("rejects invalid records and duplicate identifiers", async () => {
    const headers = { Cookie: makeAdminCookie(), "Content-Type": "application/json" };
    const invalid = await fetch(`${origin}/api/cms/admin/collections/articles`, {
      method: "PUT",
      headers,
      body: JSON.stringify({ items: [{ slug: "bad article" }] }),
    });
    expect(invalid.status).toBe(400);

    const duplicateServices = [
      defaultSiteContent.services[0],
      { ...defaultSiteContent.services[1], to: defaultSiteContent.services[0]?.to },
    ];
    const duplicate = await fetch(`${origin}/api/cms/admin/collections/services`, {
      method: "PUT",
      headers,
      body: JSON.stringify({ items: duplicateServices }),
    });
    expect(duplicate.status).toBe(400);
    expect(storedContent.services).toHaveLength(defaultSiteContent.services.length);
  });

  it("keeps draft articles out of public collections", async () => {
    const headers = { Cookie: makeAdminCookie(), "Content-Type": "application/json" };
    const draft = { ...defaultSiteContent.articles[0]!, slug: "private-draft", status: "draft" as const };
    const published = { ...defaultSiteContent.articles[1]!, slug: "public-story", status: "published" as const };

    const saved = await fetch(`${origin}/api/cms/admin/collections/articles`, {
      method: "PUT",
      headers,
      body: JSON.stringify({ items: [draft, published] }),
    });
    expect(saved.status).toBe(200);

    const admin = await fetch(`${origin}/api/cms/admin/collections`, { headers });
    const adminContent = await admin.json() as { content: { articles: Array<{ slug: string; status?: string }> } };
    expect(adminContent.content.articles.map((article) => article.slug)).toContain("private-draft");

    const publicResponse = await fetch(`${origin}/api/cms/public-collections`);
    const publicContent = await publicResponse.json() as { content: { articles: Array<{ slug: string; status?: string }> } };
    expect(publicContent.content.articles.map((article) => article.slug)).toContain("public-story");
    expect(publicContent.content.articles.map((article) => article.slug)).not.toContain("private-draft");
  });

  it("saves and returns Trusted By logos and names through the public collection", async () => {
    const headers = { Cookie: makeAdminCookie(), "Content-Type": "application/json" };
    const trusted = [
      { name: "Example Namibia", logo: "/uploads/example-namibia.webp", url: "https://example.test" },
      { name: "North Studio", logo: "/uploads/north-studio.png" },
    ];

    const saved = await fetch(`${origin}/api/cms/admin/collections/trustedBy`, {
      method: "PUT",
      headers,
      body: JSON.stringify({ items: trusted }),
    });
    expect(saved.status).toBe(200);

    const publicResponse = await fetch(`${origin}/api/cms/public-collections`);
    expect(publicResponse.status).toBe(200);
    const publicContent = await publicResponse.json() as { content: { trustedBy: typeof trusted } };
    expect(publicContent.content.trustedBy).toEqual(trusted);
  });

  it("accepts video-only project, article, and gallery media", async () => {
    const headers = { Cookie: makeAdminCookie(), "Content-Type": "application/json" };
    const project = { ...defaultSiteContent.projects[0]! };
    delete project.image;
    project.video = "/uploads/project.webm";
    project.gallery = project.gallery.map((item, index) => {
      const videoItem = { ...item, video: `/uploads/project-${index}.mp4` };
      delete videoItem.image;
      return videoItem;
    });

    const article = { ...defaultSiteContent.articles[0]! };
    delete article.image;
    article.video = "/uploads/article.mp4";

    const galleryItem = { ...defaultSiteContent.gallery[0]! };
    delete galleryItem.image;
    galleryItem.video = "/uploads/gallery.webm";

    const projectsResponse = await fetch(`${origin}/api/cms/admin/collections/projects`, {
      method: "PUT",
      headers,
      body: JSON.stringify({ items: [project] }),
    });
    const articlesResponse = await fetch(`${origin}/api/cms/admin/collections/articles`, {
      method: "PUT",
      headers,
      body: JSON.stringify({ items: [article] }),
    });
    const galleryResponse = await fetch(`${origin}/api/cms/admin/collections/gallery`, {
      method: "PUT",
      headers,
      body: JSON.stringify({ items: [galleryItem] }),
    });

    expect(projectsResponse.status).toBe(200);
    expect(articlesResponse.status).toBe(200);
    expect(galleryResponse.status).toBe(200);
    expect(storedContent.projects[0]?.video).toBe("/uploads/project.webm");
    expect(storedContent.articles[0]?.video).toBe("/uploads/article.mp4");
    expect(storedContent.gallery[0]?.video).toBe("/uploads/gallery.webm");
  });

  it("seeds only missing content keys and preserves admin edits", async () => {
    const seeded = JSON.parse(JSON.stringify(defaultSiteContent)) as SiteContent;
    seeded.services[0] = { ...seeded.services[0]!, menuNote: "Existing admin edit" };
    delete seeded.services[0]!.price;
    delete seeded.services[0]!.packages;
    const legacyMoraImage = "/__l5e/assets-v1/8a9bd257-c6c4-485c-98b4-3ddd1549f0bd/mora-brand.jpg";
    seeded.projects[0] = {
      ...seeded.projects[0]!,
      image: legacyMoraImage,
      gallery: seeded.projects[0]!.gallery.map((image) => ({ ...image, image: legacyMoraImage })),
    };
    const pool = {
      query: async (sql: string, values?: unknown[]) => {
        if (sql.includes("INSERT INTO public.cms_content_collections")) {
          const key = String(values?.[0] ?? "") as keyof SiteContent;
          if (!seeded[key]) seeded[key] = JSON.parse(String(values?.[1] ?? "[]")) as never;
          return { rows: [] };
        }
        if (sql.includes("SELECT collection_key, items")) {
          return {
            rows: Object.entries(seeded).map(([collection_key, items]) => ({ collection_key, items })),
          };
        }
        if (sql.includes("UPDATE public.cms_content_collections")) {
          const key = String(values?.[0] ?? "") as keyof SiteContent;
          seeded[key] = JSON.parse(String(values?.[1] ?? "[]")) as never;
          return { rows: [] };
        }
        return { rows: [] };
      },
    } as unknown as Pool;

    await initializeSiteContent(pool, defaultSiteContent);
    expect(seeded.services[0]?.menuNote).toBe("Existing admin edit");
    expect(seeded.services[0]?.price).toBe("Price on request");
    expect(seeded.services[0]?.packages).toEqual(defaultSiteContent.services[0]?.packages);
    expect(seeded.projects[0]?.image).toBe(defaultSiteContent.gallery[1]?.image);
    expect(seeded.projects[0]?.gallery[0]?.image).toBe(defaultSiteContent.gallery[1]?.image);
  });

  it("preserves an intentionally empty social media package list", async () => {
    const seeded = JSON.parse(JSON.stringify(defaultSiteContent)) as SiteContent;
    seeded.services[0] = { ...seeded.services[0]!, packages: [] };
    const pool = {
      query: async (sql: string, values?: unknown[]) => {
        if (sql.includes("INSERT INTO public.cms_content_collections")) return { rows: [] };
        if (sql.includes("SELECT collection_key, items")) {
          return {
            rows: Object.entries(seeded).map(([collection_key, items]) => ({ collection_key, items })),
          };
        }
        if (sql.includes("UPDATE public.cms_content_collections")) {
          const key = String(values?.[0] ?? "") as keyof SiteContent;
          seeded[key] = JSON.parse(String(values?.[1] ?? "[]")) as never;
          return { rows: [] };
        }
        return { rows: [] };
      },
    } as unknown as Pool;

    await initializeSiteContent(pool, defaultSiteContent);
    expect(seeded.services[0]?.packages).toEqual([]);
  });

  it("preserves existing social media package overrides during initialization", async () => {
    const seeded = JSON.parse(JSON.stringify(defaultSiteContent)) as SiteContent;
    const existingPackages = [
      {
        name: "Social Media 360°",
        price: "Client-specific quote",
        period: "per campaign",
        description: "Existing saved package copy",
        features: ["Existing approved deliverable"],
        featured: true,
        badge: "Existing badge",
      },
    ];
    seeded.services[0] = { ...seeded.services[0]!, packages: existingPackages };
    const pool = {
      query: async (sql: string, values?: unknown[]) => {
        if (sql.includes("INSERT INTO public.cms_content_collections")) return { rows: [] };
        if (sql.includes("SELECT collection_key, items")) {
          return {
            rows: Object.entries(seeded).map(([collection_key, items]) => ({ collection_key, items })),
          };
        }
        if (sql.includes("UPDATE public.cms_content_collections")) {
          const key = String(values?.[0] ?? "") as keyof SiteContent;
          seeded[key] = JSON.parse(String(values?.[1] ?? "[]")) as never;
          return { rows: [] };
        }
        return { rows: [] };
      },
    } as unknown as Pool;

    await initializeSiteContent(pool, defaultSiteContent);
    expect(seeded.services[0]?.packages).toEqual(existingPackages);
  });

  it("uses the supplied Social Media and Web package copy as defaults", () => {
    const socialPackages = defaultSiteContent.services.find(
      (service) => service.to === "/social-media-management-namibia",
    )?.packages ?? [];
    expect(socialPackages.map(({ name, price, period }) => [name, price, period ?? ""])).toEqual([
      ["Silver Foundation", "N$ 9900", "/month"],
      ["Gold Growth", "N$ 17900", "/month"],
      ["Platinum Transformation", "Ask for pricing", ""],
    ]);
    const gold = socialPackages.find((pkg) => pkg.name === "Gold Growth");
    expect(gold?.features).toHaveLength(13);
    expect(gold?.features).toContain(
      "Audience Persona & Targeting Strategy",
    );
    expect(gold?.features).toContain(
      "Performance Monitoring, Insight Reporting & Next-Month Optimization Plan",
    );
    expect(gold?.features).toContain("3 Revision Sessions");

    const webPackages = defaultWebsitePackages;
    expect(webPackages.map(({ name, price, period, badge }) => [
      name,
      price,
      period,
      badge ?? "",
    ])).toEqual([
      ["Silver Website", "N$12900", "One-Time Investment", ""],
      ["Gold Growth", "N$ 18900", "One-Time Investment", "MOST POPULAR"],
      ["Bespoke Web Solutions", "Price on Request", "", ""],
    ]);
  });

  it("seeds only the supplied Social Media package features", () => {
    const socialService = defaultSiteContent.services.find(
      (service) => service.to === "/social-media-management-namibia",
    );
    expect(socialService?.packages?.map(({ name, features }) => ({ name, features }))).toEqual([
      {
        name: "Silver Foundation",
        features: [
          "7 Strategic Narrative Videos (IG Reels & TikTok)",
          "5 Premium Brand Visuals (IG Feed)",
          "2 Platform Mirroring (IG & TikTok)",
          "Strategic Content Planning & Monthly Calendar",
          "Trend, Ideas & Audience Research",
          "Persuasive Scripting & Storytelling",
          "Community Management (DM & Comments response within 48h)",
          "SEO Caption Copywriting & Hashtag Strategy",
          "Performance Monitoring & Insight Reporting",
          "2 Revision Sessions",
        ],
      },
      {
        name: "Gold Growth",
        features: [
          "12 Strategic Narrative Videos (IG Reels & TikTok)",
          "10 Premium Brand Visuals (IG Feed & Facebook)",
          "3 Platform (IG, TikTok, Facebook)",
          "Strategic Ad Management (N$ 1000 Ad Spend Included)",
          "Interactive Story Engagement Strategy (Polls, Q&A, CTA & Conversations)",
          "Audience Persona & Targeting Strategy",
          "Strategic Content Planning & Monthly Calendar",
          "Trend, Ideas & Audience Research",
          "Persuasive Scripting & Storytelling",
          "Community Management (DM & Comments response within 48h)",
          "SEO Caption Copywriting & Hashtag Strategy",
          "Performance Monitoring, Insight Reporting & Next-Month Optimization Plan",
          "3 Revision Sessions",
        ],
      },
      {
        name: "Platinum Transformation",
        features: [
          "18 Strategic Narrative Videos (IG Reels & TikTok)",
          "2 High-Value Strategic Carousels (Multi-slide Brand Storytelling)",
          "10 Premium Brand Visuals (IG Feed & Facebook)",
          "Full Brand Positioning Strategy (USP, Brand Promise, Competitive Positioning)",
          "Brand Messaging Framework",
          "Storytelling Roadmap",
          "Advanced Community Management",
          "Influencer & UGC Collaboration Strategy",
          "Full Campaign Planning (Seasonal Activations, Strategic Giveaways, & Promotional Tie-ins)",
          "4 Revision Sessions",
        ],
      },
    ]);
  });
});
