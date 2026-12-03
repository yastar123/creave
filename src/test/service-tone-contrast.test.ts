import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const styles = readFileSync("src/styles.css", "utf8");

function luminance(hex: string) {
  const channels = hex.match(/[0-9a-f]{2}/gi)!.map((channel) => Number.parseInt(channel, 16) / 255);
  const linear = channels.map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  return linear[0]! * 0.2126 + linear[1]! * 0.7152 + linear[2]! * 0.0722;
}

function contrast(foreground: string, background: string) {
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0]! + 0.05) / (values[1]! + 0.05);
}

describe("service tone contrast", () => {
  it("uses AA contrast tokens for light and dark service sections", () => {
    expect(contrast("#0B0B0C", "#F2F2F0")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#666666", "#F2F2F0")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#FFFFFF", "#0B0B0C")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#B8B8B8", "#0B0B0C")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#6F6C7D", "#FFFEFA")).toBeGreaterThanOrEqual(4.5);

    expect(styles).toContain("--service-text-secondary: #666666");
    expect(styles).toContain("--service-text-secondary: #B8B8B8");
    expect(styles).toContain(".sv-label { font: 11px var(--font-detail); color: #666666");
    expect(styles).toContain(".sv-dark .sv-label { color: #B8B8B8; }");
    expect(styles).toContain(".sv-identity-index { margin-left: auto; color: #6f6c7d");
    expect(styles).toContain(".ss-head .eyebrow");
    expect(styles).toContain(".sv-motion-scene-kicker { position: absolute; z-index: 4; top: 7%; left: 8%; padding: 2px 4px; border-radius: 2px; background: #25243b; color: #FFFFFF;");
  });

  it("applies tone tokens to approach descriptions and FAQ copy", () => {
    expect(styles).toContain(
      ".service-page-tone[data-tone] > .approach-section .approach-pillars span",
    );
    expect(styles).toContain(".service-page-tone[data-tone] > .sm-faq .sm-faq-body p");
    expect(styles).toContain(
      ".service-page-tone[data-tone] > .sm-faq .sm-faq-question",
    );
    expect(styles).toContain("color: var(--service-text-secondary)");
    expect(styles).toContain("color: var(--service-text-primary)");
  });

  it("keeps italic heading accents inset from neighboring glyphs", () => {
    expect(styles).toContain("margin-inline-start: .06em; padding-inline: .04em;");
    expect(styles).toContain(".inner-hero h1 span");
  });
});
