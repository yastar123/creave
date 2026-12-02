import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CmsMediaLibrary } from "@/components/cms-admin/media-library";

describe("CMS media library", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("deletes an asset from the library and announces success", async () => {
    const id = "550e8400-e29b-41d4-a716-446655440004.png";
    let hasAsset = true;
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === "DELETE") {
        hasAsset = false;
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({ deleted: true }),
        } as Response);
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({
          assets: hasAsset ? [{
            name: id,
            url: `/uploads/${id}`,
            mimeType: "image/png",
            size: 1024,
            uploadedAt: "2026-10-26T00:00:00.000Z",
          }] : [],
        }),
      } as Response);
    });
    vi.stubGlobal("fetch", fetchMock);
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    render(
      <QueryClientProvider client={queryClient}>
        <CmsMediaLibrary />
      </QueryClientProvider>,
    );

    fireEvent.click(await screen.findByRole("button", { name: `Delete ${id}` }));
    fireEvent.click(screen.getByRole("button", { name: "Delete file" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
      `/api/cms/admin/media/${id}`,
      expect.objectContaining({ method: "DELETE" }),
    ));
    expect(await screen.findByRole("status")).toHaveTextContent(`${id} deleted.`);
  });
});
