import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CmsDashboard } from "@/components/cms-admin";
import type { CmsInquiry, CmsPageRecord } from "@/lib/cms-client";
import { getCmsPageDefaultSections, mergeCmsPageSections } from "@/lib/cms-page-defaults";
import { cmsPages, defaultCmsGlobals } from "@/lib/cms-shared";
import { defaultSiteContent } from "@/lib/studio-content";

const initialSections = [
  {
    id: "intro",
    type: "text" as const,
    title: "Introduction",
    enabled: true,
    fields: { heading: "Welcome", body: "Studio content" },
  },
];

const inquiries: CmsInquiry[] = Array.from({ length: 13 }, (_, index) => ({
  id: String(index + 1),
  name: index === 0 ? "Ada Lovelace" : `Contact ${index + 1}`,
  company: index === 0 ? "Analytical Engines" : null,
  email: index === 0 ? "ada@example.com" : `contact${index + 1}@example.com`,
  phone: "+264 81 123 4567",
  interest: "Brand identity",
  message: index === 0 ? "Please share a project proposal." : `Project request ${index + 1}`,
  whatsappOk: index === 0,
  createdAt: "2026-10-20T10:00:00.000Z",
}));

function jsonResponse(payload: unknown) {
  return Promise.resolve({
    ok: true,
    json: async () => payload,
  } as Response);
}

function setupDashboard() {
  const writes: Array<{ url: string; body: Record<string, unknown> }> = [];
  const savedService = getCmsPageDefaultSections("home").find((section) => section.id === "services")!;
  const legacyService = { ...savedService, fields: { ...savedService.fields } };
  delete legacyService.fields["mediaItems"];
  let pages: CmsPageRecord[] = cmsPages.map((page) => ({
    ...page,
    isCustom: false,
    sections: page.id === "home"
      ? [...initialSections, legacyService]
      : [],
    updatedAt: null,
  }));
  let globals = {
    navbar: { logo: "CREVORA" },
    footer: { email: "hello@crevora.com.na" },
    settings: { ...defaultCmsGlobals.settings },
  };

  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), "http://localhost");
    if (url.pathname === "/api/cms/admin/pages" && !init?.method) {
      return jsonResponse({ pages });
    }
    if (url.pathname === "/api/cms/admin/globals" && !init?.method) {
      return jsonResponse({ globals });
    }
    if (url.pathname === "/api/cms/admin/collections" && !init?.method) {
      return jsonResponse({ content: defaultSiteContent });
    }
    if (url.pathname.startsWith("/api/cms/admin/inquiries")) {
      const search = (url.searchParams.get("search") ?? "").toLowerCase();
      const matching = inquiries.filter((inquiry) =>
        [inquiry.name, inquiry.company, inquiry.email, inquiry.interest, inquiry.message]
          .filter(Boolean)
          .some((value) => value?.toLowerCase().includes(search)),
      );
      const page = Number(url.searchParams.get("page") ?? 1);
      const pageSize = Number(url.searchParams.get("pageSize") ?? 20);
      const offset = (page - 1) * pageSize;
      return jsonResponse({
        inquiries: matching.slice(offset, offset + pageSize),
        total: matching.length,
        page,
        pageSize,
      });
    }

    if (init?.method === "POST" && url.pathname === "/api/cms/admin/pages") {
      const body = JSON.parse(String(init.body ?? "{}")) as { title: string; slug: string };
      const page: CmsPageRecord = {
        id: "custom-our-approach",
        title: body.title,
        route: `/pages/${body.slug}`,
        isCustom: true,
        sections: [],
        updatedAt: null,
      };
      pages = [...pages, page];
      return jsonResponse({ page });
    }

    if (init?.method === "PATCH" && url.pathname.startsWith("/api/cms/admin/pages/")) {
      const pageId = decodeURIComponent(url.pathname.split("/").at(-1) ?? "");
      const body = JSON.parse(String(init.body ?? "{}")) as { title: string; slug: string };
      pages = pages.map((page) => page.id === pageId
        ? { ...page, title: body.title, route: `/pages/${body.slug}` }
        : page);
      return jsonResponse({ page: pages.find((page) => page.id === pageId) });
    }

    if (init?.method === "DELETE" && url.pathname.startsWith("/api/cms/admin/pages/")) {
      const pageId = decodeURIComponent(url.pathname.split("/").at(-1) ?? "");
      pages = pages.filter((page) => page.id !== pageId);
      return jsonResponse({ ok: true, pageId });
    }

    if (init?.method === "PUT") {
      const body = JSON.parse(String(init.body ?? "{}")) as Record<string, unknown>;
      writes.push({ url: url.pathname, body });
      if (url.pathname.startsWith("/api/cms/admin/pages/")) {
        const pageId = decodeURIComponent(url.pathname.split("/").at(-1) ?? "");
        pages = pages.map((page) =>
          page.id === pageId
            ? {
                ...page,
                sections: body["sections"] as CmsPageRecord["sections"],
                updatedAt: "2026-10-26T00:00:00.000Z",
              }
            : page,
        );
        return jsonResponse({
          ok: true,
          sections: body["sections"],
          updatedAt: "2026-10-26T00:00:00.000Z",
        });
      }
      const key = url.pathname.split("/").at(-1);
      if (key === "navbar" || key === "footer" || key === "settings") {
        globals = { ...globals, [key]: body["content"] as Record<string, string> };
        return jsonResponse({ ok: true, content: globals[key] });
      }
    }

    return Promise.resolve({
      ok: false,
      json: async () => ({ error: `Unexpected test request: ${url.pathname}` }),
    } as Response);
  });
  vi.stubGlobal("fetch", fetchMock);

  const onLogout = vi.fn();
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <CmsDashboard onLogout={onLogout} />
    </QueryClientProvider>,
  );

  return { fetchMock, onLogout, writes };
}

describe("CMS admin dashboard", () => {
  beforeEach(() => {
    window.confirm = vi.fn(() => true);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("shows the overview, opens the inbox, searches, expands, paginates, and signs out", async () => {
    const { onLogout, fetchMock } = setupDashboard();

    expect(
      await screen.findByRole("heading", { name: "Your site, at a glance." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Editable pages")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Inbox/ }));
    expect(await screen.findByRole("heading", { name: "Contact inbox" })).toBeInTheDocument();
    expect(await screen.findByText("Ada Lovelace")).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: /Details$/ })[0]!);
    expect(await screen.findByRole("link", { name: /ada@example.com/ })).toHaveAttribute(
      "href",
      "mailto:ada@example.com",
    );
    expect(screen.getByText("WhatsApp contact permitted")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(await screen.findByText("Page 2 of 2")).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("Search name, company, email, or message"), {
      target: { value: "Ada" },
    });
    expect(await screen.findByText("Ada Lovelace")).toBeInTheDocument();
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("search=Ada"),
        expect.objectContaining({ credentials: "include" }),
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(onLogout).toHaveBeenCalledOnce();
  }, 15_000);

  it("edits built-in page copy without exposing layout or field structure controls", async () => {
    const { writes } = setupDashboard();

    await screen.findByRole("heading", { name: "Your site, at a glance." });
    fireEvent.click(screen.getByRole("button", { name: /^Home/ }));
    expect(await screen.findByRole("heading", { name: "Home" })).toBeInTheDocument();
    expect(screen.getByTitle("Public site preview for Home")).toHaveAttribute("src", "/?__cms_preview=1");
    fireEvent.change(screen.getByRole("textbox", { name: "heading value" }), {
      target: { value: "A new home page heading" },
    });

    expect(writes).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(
      () =>
        expect(
          writes.some(
            ({ body }) =>
              (body["sections"] as Array<{ fields: Record<string, string> }> | undefined)?.[0]
                ?.fields["heading"] === "A new home page heading",
          ),
        ).toBe(true),
      { timeout: 3000 },
    );
    expect(screen.queryByRole("button", { name: /Add section/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "New field name" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Move section/ })).not.toBeInTheDocument();
    expect(writes.some(({ url }) => url === "/api/cms/admin/pages/home")).toBe(true);

    fireEvent.click(await screen.findByRole("button", { name: /Selected work Gallery/ }));
    fireEvent.change(screen.getByRole("textbox", { name: "headingStart value" }), {
      target: { value: "A different" },
    });

    fireEvent.change(screen.getByRole("textbox", { name: "Cover Image value" }), {
      target: { value: "/uploads/work-cover.jpg" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => {
      const saved = writes.at(-1)?.body["sections"] as Array<{ id: string; fields: Record<string, string> }>;
      expect(saved?.find((section) => section.id === "work")?.fields).toMatchObject({
        headingStart: "A different",
        coverImage: "/uploads/work-cover.jpg",
      });
    });

    fireEvent.click(await screen.findByRole("button", { name: /Industry tabs Cards/ }));
    expect(await screen.findByRole("textbox", { name: "Cover Image value" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "heading value" })).toHaveValue(
      "One studio — adapted to your business",
    );
  });

  it("loads and saves Privacy Policy fields in the page editor", async () => {
    const { writes } = setupDashboard();

    await screen.findByRole("heading", { name: "Your site, at a glance." });
    fireEvent.click(screen.getByRole("button", { name: "Privacy Policy" }));
    expect(await screen.findByRole("heading", { name: "Privacy Policy" })).toBeInTheDocument();

    const items = screen.getByRole("textbox", { name: "items value" });
    fireEvent.change(items, { target: { value: "Updated section|Updated privacy text." } });
    fireEvent.change(screen.getByRole("textbox", { name: "updated value" }), {
      target: { value: "2 December 2026" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      const saved = writes.find(({ url }) => url === "/api/cms/admin/pages/privacy-policy");
      expect(saved).toBeDefined();
      const sections = saved?.body["sections"] as Array<{ fields: Record<string, string> }>;
      expect(sections[0]?.fields).toMatchObject({
        items: "Updated section|Updated privacy text.",
        updated: "2 December 2026",
      });
    });
  });

  it("shows image and video upload controls directly in the homepage services section", async () => {
    const { writes } = setupDashboard();
    await screen.findByRole("heading", { name: "Your site, at a glance." });
    fireEvent.click(screen.getByRole("button", { name: /^Home/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Services Cards/ }));

    expect(await screen.findByRole("textbox", { name: "Social media service image value" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Social media service video value" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Brand identity service image value" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Brand identity service video value" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Add media override" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Media item 1 key" }), {
      target: { value: "/social-media-management-namibia" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Media item 1 image" }), {
      target: { value: "/uploads/social.jpg" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Media item 1 video" }), {
      target: { value: "/uploads/social.mp4" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => {
      const saved = writes.find(({ body }) =>
        (body["sections"] as Array<{ id: string; fields: Record<string, string> }> | undefined)
          ?.find(section => section.id === "services")?.fields["mediaItems"],
      );
      expect(saved).toBeDefined();
      const sections = saved?.body["sections"] as Array<{ id: string; fields: Record<string, string> }>;
      expect(JSON.parse(sections.find(section => section.id === "services")!.fields["mediaItems"]!)).toEqual([
        { key: "/social-media-management-namibia", image: "/uploads/social.jpg", video: "/uploads/social.mp4" },
      ]);
    });
    expect(screen.queryByRole("textbox", { name: "New field name" })).not.toBeInTheDocument();
  });

  it("edits shared navigation and footer fields and saves each change", async () => {
    const { writes } = setupDashboard();

    await screen.findByRole("heading", { name: "Your site, at a glance." });
    fireEvent.click(screen.getByRole("button", { name: /^Navigation/ }));
    expect(await screen.findByRole("heading", { name: "Navigation" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Main navigation links item 1 label" })).toHaveValue("Services");
    fireEvent.change(screen.getByRole("textbox", { name: "Main navigation links item 1 label" }), {
      target: { value: "Our services" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add item to Main navigation links" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Main navigation links item 5 label" }), {
      target: { value: "Portfolio" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Main navigation links item 5 URL" }), {
      target: { value: "/work" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Remove Main navigation links item 2" }));
    fireEvent.change(screen.getByRole("textbox", { name: "New field name" }), {
      target: { value: "primaryLink" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Starting value" }), {
      target: { value: "Home" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add field" }));
    expect(writes).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(
      () => expect(writes.some(({ url }) => url === "/api/cms/admin/globals/navbar")).toBe(true),
      { timeout: 3000 },
    );
    const savedNavbar = writes.find(({ url }) => url === "/api/cms/admin/globals/navbar");
    expect(savedNavbar?.body["content"]).toMatchObject({
      primaryLinks: expect.stringContaining("Our services|/services"),
    });
    expect((savedNavbar?.body["content"] as Record<string, string>)["primaryLinks"]).not.toContain("About|/about");
    expect((savedNavbar?.body["content"] as Record<string, string>)["primaryLinks"]).toContain("Portfolio|/work");

    fireEvent.click(screen.getByRole("button", { name: /^Footer/ }));
    expect(await screen.findByRole("heading", { name: "Footer" })).toBeInTheDocument();
    fireEvent.click(await screen.findByRole("button", { name: "Add item to Social media links" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Social media links item 1 label" }), {
      target: { value: "Instagram" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Social media links item 1 URL" }), {
      target: { value: "https://instagram.com/crevora" },
    });
    fireEvent.change(await screen.findByRole("textbox", { name: "copyright value" }), {
      target: { value: "© CREVORA" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(
      () => expect(writes.some(({ url }) => url === "/api/cms/admin/globals/footer")).toBe(true),
      { timeout: 3000 },
    );
    const savedFooter = writes.find(({ url }) => url === "/api/cms/admin/globals/footer");
    expect((savedFooter?.body["content"] as Record<string, string>)["socialLinks"]).toBe(
      "Instagram|https://instagram.com/crevora",
    );

    fireEvent.click(screen.getByRole("button", { name: /^Site settings/ }));
    expect(await screen.findByRole("heading", { name: "Site settings" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "loaderLabelLeft value" })).toHaveValue("Social Media Marketing Agency");
    expect(screen.getByRole("textbox", { name: "loaderLabelRight value" })).toHaveValue("Windhoek — NA");
    const showMaintenance = screen.getByRole("checkbox", { name: "Show maintenance page" });
    expect(showMaintenance).not.toBeChecked();
    fireEvent.click(showMaintenance);
    fireEvent.change(screen.getByRole("textbox", { name: "bannerText value" }), {
      target: { value: "Winter studio hours" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "hours value" }), {
      target: { value: "Monday to Friday, 08:00–19:00" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "phone value" }), {
      target: { value: "+264 81 555 0123" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "loaderLabelLeft value" }), {
      target: { value: "Client-specific loader text" },
    });
    expect(writes).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(
      () => expect(writes.some(({ url, body }) =>
        url === "/api/cms/admin/globals/settings"
        && (body["content"] as Record<string, string>)["hours"] === "Monday to Friday, 08:00–19:00"
        && (body["content"] as Record<string, string>)["phone"] === "+264 81 555 0123"
        && (body["content"] as Record<string, string>)["bannerText"] === "Winter studio hours"
        && (body["content"] as Record<string, string>)["loaderLabelLeft"] === "Client-specific loader text"
        && (body["content"] as Record<string, string>)["showMaintenancePage"] === "true",
      )).toBe(true),
      { timeout: 3000 },
    );
  }, 15_000);

  it("keeps an intentionally empty heading field through save and reload", async () => {
    const { writes } = setupDashboard();
    await screen.findByRole("heading", { name: "Your site, at a glance." });

    fireEvent.click(screen.getByRole("button", { name: /Brand Identity/ }));
    await screen.findByRole("heading", { name: "Brand Identity" });
    const coverageToggle = screen.getAllByRole("button", { name: /What this service covers/ })
      .find((button) => button.hasAttribute("aria-expanded"));
    expect(coverageToggle).toBeDefined();
    fireEvent.click(coverageToggle!);

    const connector = await screen.findByRole("textbox", { name: "headingMiddle value" });
    expect(connector).toHaveValue("");
    expect(screen.getAllByText("Kosongkan untuk menyembunyikan teks ini").length).toBeGreaterThan(0);
    fireEvent.change(connector, { target: { value: "your" } });
    fireEvent.change(connector, { target: { value: "" } });
    fireEvent.change(screen.getByRole("textbox", { name: "headingStart value" }), {
      target: { value: "Edited coverage heading" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    let savedSections: CmsPageRecord["sections"] = [];
    await waitFor(() => {
      const saved = writes.find(({ url }) => url === "/api/cms/admin/pages/brand-identity");
      expect(saved).toBeDefined();
      savedSections = saved?.body["sections"] as CmsPageRecord["sections"];
      expect(savedSections.find((section) => section.id === "coverage")?.fields["headingMiddle"]).toBe("");
    });

    const reloaded = mergeCmsPageSections("brand-identity", savedSections);
    expect(reloaded.find((section) => section.id === "coverage")?.fields["headingMiddle"]).toBe("");
  }, 15_000);

  it("creates, renames, and deletes a custom page from the page menu", async () => {
    const { fetchMock } = setupDashboard();

    await screen.findByRole("heading", { name: "Your site, at a glance." });
    fireEvent.click(screen.getByRole("button", { name: "Create page" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Page title" }), {
      target: { value: "Our Approach" },
    });
    fireEvent.click(screen.getAllByRole("button", { name: "Create page" }).at(-1)!);

    expect(await screen.findByRole("heading", { name: "Our Approach" })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/cms/admin/pages",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ title: "Our Approach", slug: "our-approach" }),
      }),
    );

    fireEvent.change(screen.getByRole("textbox", { name: "Page title" }), {
      target: { value: "Our Method" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: /URL slug/ }), {
      target: { value: "our-method" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save page details" }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/cms/admin/pages/custom-our-approach",
        expect.objectContaining({ method: "PATCH" }),
      );
    });

    fireEvent.click(screen.getByRole("button", { name: /Delete page/ }));
    expect(await screen.findByRole("heading", { name: "Home" })).toBeInTheDocument();
    expect(window.confirm).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/cms/admin/pages/custom-our-approach",
      expect.objectContaining({ method: "DELETE" }),
    );
  });
});
