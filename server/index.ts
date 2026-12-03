import "dotenv/config";
import { createServer as createHttpServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import express from "express";
import { rateLimit } from "express-rate-limit";
import { Pool } from "pg";
import * as z from "zod";
import type { ViteDevServer } from "vite";
import type { RenderedPage } from "../src/entry-server";
import type { SiteContent } from "../src/lib/site-content-shared";
import {
  initializeCmsPages,
  initializeSiteContent,
  loadPublicCmsGlobals,
  loadCmsPageSections,
  loadSiteContent,
  registerCmsRoutes,
} from "./cms";
import { registerAuthRoutes } from "./auth";
import { getConfiguredAdminPath } from "./admin-path";
import { registerCmsMediaRoutes } from "./media";
import { cmsJsonBodyParser } from "./cms-body-parser";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const clientDirectory = path.join(projectRoot, "dist", "client");
const isProduction = process.env["NODE_ENV"] === "production";
const port = Number(process.env["PORT"] ?? 5000);

if (!process.env["DATABASE_URL"]) {
  throw new Error("DATABASE_URL is required to start the Express server.");
}

const pool = new Pool({ connectionString: process.env["DATABASE_URL"] });
const app = express();
const httpServer = createHttpServer(app);
let viteServerForShutdown: ViteDevServer | undefined;
type PageRenderer = {
  defaultSiteContent: SiteContent;
  renderPage: (
    url: string,
    content: SiteContent,
    cmsPageSections: RenderedPage["cmsPageSections"],
    adminPath: string,
  ) => Promise<RenderedPage>;
};
let productionRenderer: Promise<PageRenderer> | undefined;

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(cmsJsonBodyParser);

registerAuthRoutes(app, pool);
registerCmsRoutes(app, pool);
const mediaDirectory = path.join(projectRoot, "public", "uploads");
registerCmsMediaRoutes(app, mediaDirectory, pool);
app.use("/uploads", express.static(mediaDirectory, { immutable: true, maxAge: "1y" }));

const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  company: z.string().trim().max(120).default(""),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().min(7).max(20).regex(/^[+0-9()\s-]+$/),
  interest: z.string().trim().min(1).max(120),
  message: z.string().trim().min(10).max(1000),
  whatsappOk: z.boolean(),
  privacyConsent: z.boolean().refine((value) => value, "Privacy consent is required."),
  honeypot: z.string().max(200).default(""),
});

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many enquiries. Please wait a little and try again." },
});

app.get("/api/health", async (_request, response) => {
  try {
    await pool.query("SELECT 1");
    response.json({ ok: true, database: "connected" });
  } catch (error) {
    console.error("Database health check failed:", error);
    response.status(503).json({ ok: false, database: "unavailable" });
  }
});

app.post("/api/contact", contactLimiter, async (request, response) => {
  const result = contactSchema.safeParse(request.body);

  if (!result.success) {
    response.status(400).json({
      error: "Please check the submitted fields and privacy consent.",
      fieldErrors: result.error.flatten().fieldErrors,
    });
    return;
  }

  const inquiry = result.data;

  // Quietly accept honeypot submissions without storing them.
  if (inquiry.honeypot.trim()) {
    response.status(202).json({ ok: true });
    return;
  }

  try {
    await pool.query(
      `INSERT INTO public.contact_inquiries
        (name, company, email, phone, interest, message, whatsapp_ok, privacy_consent_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
      [
        inquiry.name,
        inquiry.company || null,
        inquiry.email.toLowerCase(),
        inquiry.phone,
        inquiry.interest,
        inquiry.message,
        inquiry.whatsappOk,
      ],
    );

    response.status(201).json({ ok: true });
  } catch (error) {
    console.error("Contact enquiry could not be saved:", error);
    response.status(503).json({
      error: "We could not save your enquiry right now. Please try again shortly.",
    });
  }
});

async function startServer() {
  getConfiguredAdminPath();
  await pool.query("SELECT 1");

  if (isProduction) {
    app.use(express.static(clientDirectory, { index: false }));
  } else {
    const { createServer: createViteServer } = await import("vite");
    viteServerForShutdown = await createViteServer({
      configFile: path.join(projectRoot, "vite.config.ts"),
      appType: "custom",
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
    });
    app.use(viteServerForShutdown.middlewares);
  }

  const pageRenderer = await loadPageRenderer();
  await initializeSiteContent(pool, pageRenderer.defaultSiteContent);
  await initializeCmsPages(pool);

  app.use(async (request, response, next) => {
    if (request.method !== "GET" || request.path.startsWith("/api/")) {
      next();
      return;
    }

    const adminPath = getConfiguredAdminPath();
    const pathname = new URL(request.originalUrl, "http://localhost").pathname;
    if (["/admin", "/login", "/sign-in"].includes(pathname)) {
      response.status(404).type("text").send("Page not found.");
      return;
    }
    try {
      const sourceHtml = await readFile(
        path.join(isProduction ? clientDirectory : projectRoot, "index.html"),
        "utf8",
      );
      const template = viteServerForShutdown
        ? await viteServerForShutdown.transformIndexHtml(request.originalUrl, sourceHtml)
        : sourceHtml;
      const page = await renderReactPage(request.originalUrl);
      if (pathname === adminPath || (pathname === "/maintenance" && page.status === 200)) {
        response.setHeader("X-Robots-Tag", "noindex, nofollow");
      }
      const html = injectRenderedPage(template, page, pathname === adminPath);
      response.status(page.status).type("html").send(html);
    } catch (error) {
      if (viteServerForShutdown && error instanceof Error) {
        viteServerForShutdown.ssrFixStacktrace(error);
      }
      next(error);
    }
  });

  app.use((request, response) => {
    if (request.path.startsWith("/api/")) {
      response.status(404).json({ error: "API endpoint not found." });
      return;
    }

    response.status(404).type("text").send("Page not found.");
  });

  app.use(
    (
      error: unknown,
      _request: express.Request,
      response: express.Response,
      _next: express.NextFunction,
    ) => {
      console.error("Request failed:", error);
      if (typeof error === "object" && error !== null && "type" in error && error.type === "entity.too.large") {
        response.status(413).json({ error: "Request payload is too large." });
        return;
      }
      response.status(500).json({ error: "An unexpected server error occurred." });
    },
  );

  httpServer.listen(port, "0.0.0.0", () => {
    console.log(`CREVORA is running on port ${port} (${isProduction ? "production" : "development"}).`);
  });
}

async function shutdown() {
  await new Promise<void>((resolve, reject) => {
    httpServer.close((error) => (error ? reject(error) : resolve()));
  });
  await pool.end();
  await viteCleanup();
}

async function viteCleanup() {
  await viteServerForShutdown?.close();
}

async function renderReactPage(url: string): Promise<RenderedPage> {
  const cmsPageIdByRoute: Record<string, string> = {
    "/social-media-management-namibia": "social-media-management",
    "/brand-identity-namibia": "brand-identity",
    "/creative-visuals-motion-namibia": "creative-visuals",
    "/web-solutions-namibia": "web-solutions",
    "/privacy-policy": "privacy-policy",
    "/terms": "terms",
  };
  const pathname = new URL(url, "http://localhost").pathname;
  const pageId = cmsPageIdByRoute[pathname];
  const cmsPageSectionsPromise = pageId
    ? loadCmsPageSections(pool, pageId).then((sections) => ({ [pageId]: sections }))
    : Promise.resolve({});
  const [renderer, content, cmsPageSections, globals] = await Promise.all([
    loadPageRenderer(),
    loadSiteContent(pool, true),
    cmsPageSectionsPromise,
    loadPublicCmsGlobals(pool),
  ]);
  return renderer.renderPage(
    url,
    content,
    cmsPageSections,
    getConfiguredAdminPath(),
    globals.settings["showMaintenancePage"] === "true",
    globals,
  );
}

async function loadPageRenderer(): Promise<PageRenderer> {
  if (viteServerForShutdown) {
    return viteServerForShutdown.ssrLoadModule("/src/entry-server.tsx") as Promise<PageRenderer>;
  }
  productionRenderer ??= import(
    pathToFileURL(path.join(projectRoot, "dist", "server", "entry-server.js")).href
  ) as Promise<PageRenderer>;
  return productionRenderer;
}

function injectRenderedPage(template: string, page: RenderedPage, isAdminPage = false): string {
  const title = page.head.meta.find((entry) => entry.title)?.title;
  const titleMarkup = title ? `<title>${escapeHtml(title)}</title>` : "";
  const metaMarkup = page.head.meta
    .filter((entry) => (entry.name || entry.property) && entry.content)
    .map((entry) => {
      const attributes = [
        entry.name ? `name="${escapeHtml(entry.name)}"` : "",
        entry.property ? `property="${escapeHtml(entry.property)}"` : "",
        `content="${escapeHtml(entry.content ?? "")}"`,
        'data-route-meta="true"',
      ].filter(Boolean);
      return `<meta ${attributes.join(" ")} />`;
    })
    .join("");
  const scriptsMarkup = page.head.scripts
    .map((entry) => {
      const type = entry.type ? ` type="${escapeHtml(entry.type)}"` : "";
      const body = (entry.children ?? "").replace(/</g, "\\u003c");
      return `<script${type} data-route-meta="true">${body}</script>`;
    })
    .join("");
  const pageHtml = template.replace("<!--app-html-->", page.markup);
  const serializedContent = JSON.stringify(page.siteContent).replace(/[<>&\u2028\u2029]/g, (character) => {
    const escapes: Record<string, string> = {
      "<": "\\u003c",
      ">": "\\u003e",
      "&": "\\u0026",
      "\u2028": "\\u2028",
      "\u2029": "\\u2029",
    };
    return escapes[character] ?? character;
  });
  const contentBootstrap = `<script id="crevora-site-content" type="application/json">${serializedContent}</script>`;
  const serializedCmsPageSections = JSON.stringify(page.cmsPageSections).replace(/[<>&\u2028\u2029]/g, (character) => {
    const escapes: Record<string, string> = {
      "<": "\\u003c",
      ">": "\\u003e",
      "&": "\\u0026",
      "\u2028": "\\u2028",
      "\u2029": "\\u2029",
    };
    return escapes[character] ?? character;
  });
  const cmsPageSectionsBootstrap = `<script id="crevora-cms-page-sections" type="application/json">${serializedCmsPageSections}</script>`;
  const adminPathBootstrap = `<script id="crevora-admin-path" type="application/json">${JSON.stringify(page.adminPath)}</script>`;
  const serializedCmsGlobals = JSON.stringify(page.cmsGlobals).replace(/[<>&\u2028\u2029]/g, (character) => {
    const escapes: Record<string, string> = {
      "<": "\\u003c",
      ">": "\\u003e",
      "&": "\\u0026",
      "\u2028": "\\u2028",
      "\u2029": "\\u2029",
    };
    return escapes[character] ?? character;
  });
  const cmsGlobalsBootstrap = `<script id="crevora-cms-globals" type="application/json">${serializedCmsGlobals}</script>`;

  const adminMeta = isAdminPage
    ? '<meta name="robots" content="noindex, nofollow" data-route-meta="true">'
    : "";

  return pageHtml
    .replace(/<title>[\s\S]*?<\/title>/i, titleMarkup || "<title>CREVORA — Creative with purpose</title>")
    .replace("</head>", `${adminMeta}${metaMarkup}${scriptsMarkup}</head>`)
    .replace(/<\/body>/i, `${contentBootstrap}${cmsPageSectionsBootstrap}${adminPathBootstrap}${cmsGlobalsBootstrap}</body>`);
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character] ?? character;
  });
}

process.once("SIGINT", () => void shutdown());
process.once("SIGTERM", () => void shutdown());

startServer().catch(async (error) => {
  console.error("Express server failed to start:", error);
  await pool.end();
  process.exitCode = 1;
});
