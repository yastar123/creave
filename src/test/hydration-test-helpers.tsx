import { StrictMode, act } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { expect, vi } from "vitest";

import { renderPage } from "@/entry-server";
import { getRouter } from "@/router";
import { defaultSiteContent } from "@/lib/studio-content";

class TestIntersectionObserver implements IntersectionObserver {
  readonly root = null;
  readonly rootMargin = "0px";
  readonly thresholds = [0];

  constructor(_callback: IntersectionObserverCallback) {}

  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

class TestResizeObserver implements ResizeObserver {
  constructor(_callback: ResizeObserverCallback) {}
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

export async function assertHydrationAndNavigation(initialPath: string, nextPath: string) {
  const serverPage = await renderPage(initialPath, defaultSiteContent);
  document.body.innerHTML = `<div id="root">${serverPage.markup}</div>`;
  const container = document.getElementById("root");
  if (!container) throw new Error("Missing test root.");

  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("IntersectionObserver", TestIntersectionObserver);
  vi.stubGlobal("ResizeObserver", TestResizeObserver);
  Object.defineProperty(window, "IntersectionObserver", {
    configurable: true,
    value: TestIntersectionObserver,
  });
  Object.defineProperty(window, "ResizeObserver", {
    configurable: true,
    value: TestResizeObserver,
  });
  vi.spyOn(window, "requestAnimationFrame").mockImplementation(() => 1);
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});

  const reactErrors: string[] = [];
  const consoleError = vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
    reactErrors.push(args.map(String).join(" "));
  });
  const router = getRouter(defaultSiteContent, initialPath);
  await router.load();

  let root: Root | undefined;
  try {
    await act(async () => {
      root = hydrateRoot(
        container,
        <StrictMode>
          <RouterProvider router={router} />
        </StrictMode>,
        {
          onRecoverableError: (error, info) => {
            reactErrors.push(`${error.message}\n${info.componentStack ?? ""}`);
          },
        },
      );
      await Promise.resolve();
    });

    await act(async () => {
      await router.navigate({ to: nextPath });
    });

    expect(reactErrors).toEqual([]);
    expect(consoleError).not.toHaveBeenCalled();
  } finally {
    await act(async () => {
      root?.unmount();
    });
    document.body.innerHTML = "";
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
}
