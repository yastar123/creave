import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import process from "node:process";

const defaultRoutes = [
  "/",
  "/brand-identity-namibia",
  "/creative-visuals-motion-namibia",
  "/social-media-management-namibia",
  "/web-solutions-namibia",
  "/services",
  "/about",
  "/contact",
];
const defaultWidths = [360, 390, 768, 1024, 1440];
const baseUrl = process.argv.find((arg) => arg.startsWith("--base-url="))?.split("=")[1]
  ?? "http://127.0.0.1:5182";
const routeArgument = process.argv.find((arg) => arg.startsWith("--routes="))?.slice("--routes=".length);
const widthArgument = process.argv.find((arg) => arg.startsWith("--widths="))?.slice("--widths=".length);
const routes = routeArgument ? routeArgument.split(",").filter(Boolean) : defaultRoutes;
const widths = widthArgument
  ? widthArgument.split(",").map(Number).filter((width) => Number.isInteger(width) && width > 0)
  : defaultWidths;
const screenshotDir = process.argv.find((arg) => arg.startsWith("--screenshot-dir="))?.split("=")[1];
const screenshotSelector = process.argv.find((arg) => arg.startsWith("--screenshot-selector="))?.slice("--screenshot-selector=".length);
const reportPath = process.argv.find((arg) => arg.startsWith("--report="))?.split("=")[1];
const edgePath = process.env.EDGE_PATH
  ?? [
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ].find((candidate) => process.platform === "win32" && candidate);

if (!edgePath) throw new Error("Set EDGE_PATH to the Edge executable.");

const profilePath = await mkdtemp(path.join(os.tmpdir(), "crevora-contrast-"));
const browser = spawn(edgePath, [
  "--headless=new",
  "--disable-gpu",
  "--hide-scrollbars",
  "--no-first-run",
  "--remote-debugging-port=0",
  `--user-data-dir=${profilePath}`,
  "about:blank",
], { stdio: "ignore", windowsHide: true });

let page;
let browserCdp;
try {
  const activeFile = path.join(profilePath, "DevToolsActivePort");
  let port;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try {
      port = Number((await readFile(activeFile, "utf8")).split("\n")[0]);
      if (port) break;
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  if (!port) throw new Error("Edge did not expose a CDP port.");

  const version = await fetch(`http://127.0.0.1:${port}/json/version`).then((response) => response.json());
  browserCdp = await connect(version.webSocketDebuggerUrl);
  const target = await browserCdp.send("Target.createTarget", { url: "about:blank" });
  const targetInfo = await fetch(`http://127.0.0.1:${port}/json/list`).then((response) => response.json());
  const targetUrl = targetInfo.find((item) => item.id === target.targetId)?.webSocketDebuggerUrl;
  if (!targetUrl) throw new Error("Could not attach to the Edge page target.");
  page = await connect(targetUrl);
  await page.send("Page.enable");
  await page.send("Runtime.enable");

  const results = [];
  for (const route of routes) {
    for (const width of widths) {
      for (const reducedMotion of [false, true]) {
        await page.send("Emulation.setDeviceMetricsOverride", {
          width,
          height: 900,
          deviceScaleFactor: 1,
          mobile: false,
        });
        await page.send("Emulation.setEmulatedMedia", {
          features: [{ name: "prefers-reduced-motion", value: reducedMotion ? "reduce" : "no-preference" }],
        });
        await page.send("Page.navigate", { url: new URL(route, baseUrl).href });
        await waitForPage(page, route);
        const scan = await evaluate(page, scanPage);
        const exactWidth = scan.innerWidth === width;
        if (!exactWidth) {
          throw new Error(`Viewport mismatch for ${route}: requested ${width}, got ${scan.innerWidth}`);
        }

        if (screenshotDir && !reducedMotion && [390, 1440].includes(width)) {
          if (screenshotSelector) {
            const screenshotState = await evaluate(
              page,
              `(() => {
                const element = document.querySelector(${JSON.stringify(screenshotSelector)});
                if (!element) return { found: false, innerWidth };
                element.scrollIntoView({ block: "center", behavior: "instant" });
                return { found: true, innerWidth };
              })()`,
            );
            if (!screenshotState.found) {
              throw new Error(`Screenshot selector was not found for ${route}: ${screenshotSelector}`);
            }
            await new Promise((resolve) => setTimeout(resolve, 500));
          }
          const screenshotWidth = await evaluate(page, "innerWidth");
          if (screenshotWidth !== width) {
            throw new Error(`Screenshot viewport mismatch for ${route}: requested ${width}, got ${screenshotWidth}`);
          }
          await fsMkdir(screenshotDir);
          const screenshot = await page.send("Page.captureScreenshot", {
            format: "png",
            captureBeyondViewport: false,
            fromSurface: true,
          });
          const fileName = `${route === "/" ? "home" : route.slice(1)}-${width}${reducedMotion ? "-reduced" : ""}.png`;
          const filePath = path.join(screenshotDir, fileName);
          await writeFile(filePath, Buffer.from(screenshot.data, "base64"));
          scan.screenshot = { path: filePath, innerWidth: screenshotWidth };
        }

        results.push({ route, width, reducedMotion, ...scan });
        console.log(`${route} ${width}px reducedMotion=${reducedMotion}: ${scan.checked} text nodes, ${scan.failures.length} below AA, ${scan.horizontalOverflow}px horizontal overflow, ${scan.hiddenReveals.length} hidden reveal nodes`);
      }
    }
  }

  const report = {
    baseUrl,
    screenshots: results.filter((result) => result.screenshot).map((result) => result.screenshot),
    audits: results,
  };
  if (reportPath) {
    await fsMkdir(path.dirname(reportPath));
    await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  }
  const failures = results.flatMap((result) => result.failures.map((failure) => ({
    route: result.route,
    width: result.width,
    reducedMotion: result.reducedMotion,
    ...failure,
  })));
  const hidden = results.flatMap((result) => result.hiddenReveals.map((failure) => ({
    route: result.route,
    width: result.width,
    reducedMotion: result.reducedMotion,
    ...failure,
  })));
  const solidSurfaceFailures = failures.filter((failure) => !failure.backgroundLayers.length);
  const visualSurfaceReviews = failures.filter((failure) => failure.backgroundLayers.length > 0);
  const overflows = results.filter((result) => result.horizontalOverflow > 0);
  console.log(JSON.stringify({
    reportPath,
    screenshotCount: report.screenshots.length,
    screenshots: report.screenshots,
    totalTextNodes: results.reduce((sum, result) => sum + result.checked, 0),
    totalContrastFailures: failures.length,
    solidSurfaceContrastFailures: solidSurfaceFailures.length,
    visualSurfaceTextReviews: visualSurfaceReviews.length,
    totalHiddenRevealNodes: hidden.length,
    horizontalOverflowRoutes: overflows.map(({ route, width, horizontalOverflow }) => ({ route, width, horizontalOverflow })),
    contrastFailures: failures.slice(0, 60),
    visualSurfaceTextReviews: visualSurfaceReviews.slice(0, 30),
    hiddenRevealNodes: hidden.slice(0, 30),
  }, null, 2));
  if (solidSurfaceFailures.length || hidden.length || overflows.length) process.exitCode = 1;
} finally {
  await page?.close();
  await browserCdp?.send("Browser.close").catch(() => undefined);
  if (browser.exitCode === null) {
    browser.kill();
    await new Promise((resolve) => browser.once("exit", resolve));
  }
  await new Promise((resolve) => setTimeout(resolve, 250));
  await rm(profilePath, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

async function connect(url) {
  const socket = new WebSocket(url);
  const pending = new Map();
  let nextId = 0;
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (!message.id) return;
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    clearTimeout(request.timeout);
    if (message.error) request.reject(new Error(message.error.message));
    else request.resolve(message.result);
  });
  return {
    send(method, params = {}) {
      const id = ++nextId;
      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          if (!pending.has(id)) return;
          pending.delete(id);
          reject(new Error(`CDP command timed out: ${method}`));
        }, 15000);
        pending.set(id, { resolve, reject, timeout });
        socket.send(JSON.stringify({ id, method, params }));
      });
    },
    close() {
      socket.close();
    },
  };
}

async function waitForPage(cdp, route) {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    const state = await evaluate(cdp, "({ ready: document.readyState, path: location.pathname })");
    if (state.ready === "complete" && state.path === route) {
      await new Promise((resolve) => setTimeout(resolve, 1800));
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  const state = await evaluate(cdp, "({ ready: document.readyState, path: location.pathname })");
  throw new Error(`Timed out waiting for ${route}; current state is ${JSON.stringify(state)}.`);
}

async function evaluate(cdp, expression) {
  const response = await cdp.send("Runtime.evaluate", {
    expression: typeof expression === "function" ? `(${expression.toString()})()` : expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (response.exceptionDetails) {
    throw new Error(response.exceptionDetails.text ?? "Page evaluation failed.");
  }
  return response.result.value;
}

async function fsMkdir(directory) {
  const { mkdir } = await import("node:fs/promises");
  await mkdir(directory, { recursive: true });
}

async function scanPage() {
  const wait = (time) => new Promise((resolve) => setTimeout(resolve, time));
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = 1;
  colorCanvas.height = 1;
  const colorContext = colorCanvas.getContext("2d", { willReadFrequently: true });
  if (!colorContext) throw new Error("Canvas color conversion is unavailable.");
  const colorCache = new Map();
  const scrollStep = Math.max(300, Math.floor(innerHeight * 0.72));
  for (let y = 0; y < document.documentElement.scrollHeight; y += scrollStep) {
    scrollTo(0, y);
    await wait(90);
  }
  scrollTo(0, document.documentElement.scrollHeight);
  await wait(1400);
  scrollTo(0, 0);
  await wait(1000);

  const parseColor = (value) => {
    if (colorCache.has(value)) return colorCache.get(value);
    const rgb = value.match(/^rgba?\(([^)]*)\)$/i);
    if (rgb && !rgb[1].includes("%")) {
      const values = rgb[1].match(/[\d.]+/g)?.map(Number);
      if (values && values.length >= 3) {
        const color = [values[0] / 255, values[1] / 255, values[2] / 255, values[3] ?? 1];
        colorCache.set(value, color);
        return color;
      }
    }

    colorContext.clearRect(0, 0, 1, 1);
    colorContext.fillStyle = "rgba(0, 0, 0, 0)";
    colorContext.fillStyle = value;
    colorContext.fillRect(0, 0, 1, 1);
    const [red, green, blue, alpha] = colorContext.getImageData(0, 0, 1, 1).data;
    const color = [red / 255, green / 255, blue / 255, alpha / 255];
    colorCache.set(value, color);
    return color;
  };
  const blend = (front, back) => {
    const alpha = front[3];
    return [
      front[0] * alpha + back[0] * (1 - alpha),
      front[1] * alpha + back[1] * (1 - alpha),
      front[2] * alpha + back[2] * (1 - alpha),
      1,
    ];
  };
  const luminance = (color) => {
    const channels = color.slice(0, 3).map((channel) =>
      channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
    );
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  };
  const ratio = (foreground, background) => {
    const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
    return (values[0] + 0.05) / (values[1] + 0.05);
  };
  const label = (element) => {
    const parts = [];
    for (let current = element; current && current.nodeType === 1; current = current.parentElement) {
      const name = current.tagName.toLowerCase();
      const classes = typeof current.className === "string"
        ? current.className.trim().split(/\s+/).filter(Boolean).slice(0, 2).join(".")
        : "";
      parts.unshift(`${name}${current.id ? `#${current.id}` : ""}${classes ? `.${classes}` : ""}`);
      if (parts.length >= 5) break;
    }
    return parts.join(" > ");
  };
  const effectiveBackground = (element) => {
    let result = [1, 1, 1, 1];
    const layers = [];
    const ancestors = [];
    for (let current = element; current; current = current.parentElement) ancestors.push(current);
    for (const current of ancestors.reverse()) {
      const style = getComputedStyle(current);
      const color = parseColor(style.backgroundColor);
      if (color && color[3] > 0) result = blend(color, result);
      if (current.matches(".studio-header.on-dark")) {
        layers.push({ selector: label(current), type: "on-dark-hero-backdrop" });
      }
      if (style.backgroundImage !== "none") {
        layers.push({ selector: label(current), type: "background-image", value: style.backgroundImage.slice(0, 100) });
      }
      for (const pseudo of ["::before", "::after"]) {
        const pseudoStyle = getComputedStyle(current, pseudo);
        if (pseudoStyle.backgroundImage !== "none" && pseudoStyle.content !== "none") {
          layers.push({ selector: `${label(current)}${pseudo}`, type: "gradient-or-image", value: pseudoStyle.backgroundImage.slice(0, 100) });
        }
      }
      if ([...current.children].some((child) =>
        ["IMG", "VIDEO"].includes(child.tagName) && getComputedStyle(child).position === "absolute",
      )) {
        layers.push({ selector: label(current), type: "positioned-media" });
      }
    }
    return { color: result, layers };
  };

  const checked = [];
  const hiddenReveals = [];
  for (const element of document.querySelectorAll("body *")) {
    const text = [...element.childNodes]
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent.trim())
      .filter(Boolean)
      .join(" ");
    if (!text || element.closest(".visually-hidden")) continue;
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) continue;
    const style = getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden") continue;
    let opacity = 1;
    for (let current = element; current; current = current.parentElement) {
      opacity *= Number(getComputedStyle(current).opacity);
    }
    if (opacity < 0.05) {
      if (element.closest(".reveal, .img-reveal")) {
        hiddenReveals.push({ selector: label(element), text: text.slice(0, 140), opacity });
      }
      continue;
    }

    const background = effectiveBackground(element);
    const foreground = parseColor(style.color);
    if (!foreground) continue;
    const visibleForeground = blend([foreground[0], foreground[1], foreground[2], foreground[3] * opacity], background.color);
    const fontSize = Number.parseFloat(style.fontSize);
    const bold = Number.parseInt(style.fontWeight, 10) >= 600;
    const largeText = fontSize >= 24 || (fontSize >= 18.66 && bold);
    const contrastRatio = ratio(visibleForeground, background.color);
    const threshold = largeText ? 3 : 4.5;
    const record = {
      selector: label(element),
      text: text.slice(0, 180),
      color: style.color,
      effectiveBackground: `rgb(${background.color.slice(0, 3).map((channel) => Math.round(channel * 255)).join(", ")})`,
      contrast: Number(contrastRatio.toFixed(2)),
      threshold,
      passes: contrastRatio >= threshold,
      backgroundLayers: background.layers,
    };
    checked.push(record);
  }

  const failures = checked.filter((record) => !record.passes);
  return {
    innerWidth,
    horizontalOverflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth,
    checked: checked.length,
    passed: checked.length - failures.length,
    failures,
    hiddenReveals,
    lowContrastSurfaces: [...new Set(failures.flatMap((failure) => failure.backgroundLayers.map((layer) => layer.type)))],
  };
}
