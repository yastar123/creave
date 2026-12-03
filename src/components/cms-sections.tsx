import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";

import { usePublicCmsPage } from "@/lib/cms-client";
import {
  getCmsPageDefaultSections,
  mergeCmsPageSections,
} from "@/lib/cms-page-defaults";
import type { CmsSection } from "@/lib/cms-shared";
import { CMS_PREVIEW_READY, isCmsPreviewFrame, isCmsPreviewUpdate } from "@/lib/cms-preview";
import { SiteMedia } from "@/components/site-media";
import { HIDDEN_ROUTE_LINKS_ENABLED } from "@/lib/home-sections";

type CmsPageContextValue = {
  pageId: string;
  sections: CmsSection[];
  loaded: boolean;
};

const CmsPageContext = createContext<CmsPageContextValue>({
  pageId: "",
  sections: [],
  loaded: false,
});

export function CmsPageContent({ pageId, children }: { pageId: string; children: ReactNode }) {
  const query = usePublicCmsPage(pageId);
  const [previewSections, setPreviewSections] = useState<CmsSection[] | null>(null);
  const previewFrame = isCmsPreviewFrame();
  const defaults = getCmsPageDefaultSections(pageId);
  const source = (previewSections ?? query.data?.sections ?? defaults).filter(
    (section) => !(pageId === "about" && section.id === "gallery"),
  );
  const sections = mergeCmsPageSections(pageId, source);

  useEffect(() => {
    if (!previewFrame) return;
    const announceReady = () => {
      window.parent.postMessage({ type: CMS_PREVIEW_READY, pageId }, window.location.origin);
    };
    const onMessage = (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      if (!isCmsPreviewUpdate(event.data) || event.data.pageId !== pageId) return;
      if (event.data.sections) setPreviewSections(event.data.sections);
      window.clearInterval(readyInterval);
    };
    const readyInterval = window.setInterval(announceReady, 500);
    window.addEventListener("message", onMessage);
    announceReady();
    return () => {
      window.clearInterval(readyInterval);
      window.removeEventListener("message", onMessage);
    };
  }, [pageId, previewFrame]);

  return (
    <CmsPageContext.Provider value={{ pageId, sections, loaded: query.isSuccess || query.isError }}>
      {children}
    </CmsPageContext.Provider>
  );
}

export function useCmsPageSections() {
  return useContext(CmsPageContext).sections;
}

export function CmsText({
  sectionId,
  field,
  children,
  asSpan = false,
  separatorAfter,
}: {
  sectionId: string;
  field: string;
  children: ReactNode;
  asSpan?: boolean;
  separatorAfter?: string;
}) {
  const { sections } = useContext(CmsPageContext);
  const section = sections.find((item) => item.id === sectionId);
  const value = section && Object.prototype.hasOwnProperty.call(section.fields, field)
    ? section.fields[field]
    : children;
  if (value === "") return null;
  const content = asSpan ? <span>{value}</span> : value;
  return separatorAfter && value ? <>{content}{separatorAfter}</> : content;
}

export function CmsPageBlock({ sectionId, children }: { sectionId: string; children: ReactNode }) {
  const { sections, loaded } = useContext(CmsPageContext);
  const section = sections.find((item) => item.id === sectionId);
  if (!section) return loaded ? null : children;
  return section.enabled !== false ? children : null;
}

const serviceSectionIds = new Set([
  "hero",
  "visual",
  "intro",
  "coverage",
  "packages",
  "benefits",
  "audience",
  "faq",
  "approach",
]);

export function CmsServicePageBlock({
  sectionId,
  children,
  fallbackHeading,
}: {
  sectionId: string;
  children: ReactNode;
  fallbackHeading?: ReactNode;
}) {
  const { sections, loaded } = useContext(CmsPageContext);
  const section = sections.find((item) => item.id === sectionId);
  if (!section) {
    if (!loaded) return children;
    return sectionId === "hero" && fallbackHeading
      ? <h1 className="visually-hidden">{fallbackHeading}</h1>
      : null;
  }
  if (section.enabled === false) {
    return sectionId === "hero" && fallbackHeading
      ? <h1 className="visually-hidden">{fallbackHeading}</h1>
      : null;
  }

  const visibleServiceSections = sections.filter(
    (item) => serviceSectionIds.has(item.id) && item.enabled !== false,
  );
  const toneIndex = visibleServiceSections.findIndex((item) => item.id === sectionId);
  const tone = toneIndex >= 0 && toneIndex % 2 === 0 ? "dark" : "light";

  return (
    <div className="service-page-tone" data-tone={tone} data-section-id={sectionId}>
      {children}
    </div>
  );
}

function lines(value: string | undefined) {
  return (value ?? "").split("\n").map((line) => line.trim()).filter(Boolean);
}

function safeHref(value: string | undefined) {
  const href = value?.trim() ?? "";
  let destination = href;
  if (/^https?:\/\//i.test(destination)) {
    try {
      const url = new URL(destination);
      if (!["crevora.co", "www.crevora.co"].includes(url.hostname)) return href;
      destination = url.pathname;
    } catch {
      return "";
    }
  }
  const path = destination.split(/[?#]/, 1)[0] ?? "";
  if (
    !HIDDEN_ROUTE_LINKS_ENABLED
    && /^\/(?:work(?:\/|$)|journal(?:\/|$)|social-media-portfolio(?:\/|$))/i.test(path)
  ) return "";
  if (/^(https?:|mailto:|tel:|\/|#)/i.test(href)) return href;
  return "";
}

function safeImage(value: string | undefined) {
  const url = value?.trim() ?? "";
  return /^(https?:\/\/|\/)/i.test(url) ? url : "";
}

export function CmsSectionPreview({ section }: { section: CmsSection }) {
  const fields = section.fields;
  const items = lines(fields["items"]);
  const title = fields["heading"] || fields["title"] || section.title;
  const body = fields["body"] || "";
  const image = safeImage(fields["image"]);
  const video = safeImage(fields["video"]);
  const href = safeHref(fields["link"]);

  if (!section.enabled) return null;

  if (section.type === "hero") {
    return (
      <section className="cms-public-section cms-public-hero">
        <span className="eyebrow">{fields["eyebrow"] || section.title}</span>
        <h2>{title}</h2>
        {body && <p>{body}</p>}
        {fields["buttonLabel"] && href && <a className="cms-public-link" href={href}>{fields["buttonLabel"]}<ArrowUpRight size={16} /></a>}
      </section>
    );
  }

  if (section.type === "image-text") {
    return (
      <section className="cms-public-section cms-public-image-text">
        {(image || video) && <SiteMedia src={image} video={video} alt={fields["imageAlt"] || ""} loading="lazy" />}
        <div><span className="eyebrow">{fields["eyebrow"] || section.title}</span><h2>{title}</h2>{body && <p>{body}</p>}</div>
      </section>
    );
  }

  if (section.type === "cards" || section.type === "gallery" || section.type === "stats") {
    return (
      <section className={`cms-public-section cms-public-${section.type}`}>
        <span className="eyebrow">{fields["eyebrow"] || section.title}</span>
        <h2>{title}</h2>
        {body && <p>{body}</p>}
        <div className="cms-public-items">{items.map((item, index) => <article key={`${section.id}-${index}`}><span>0{index + 1}</span><p>{item}</p></article>)}</div>
      </section>
    );
  }

  if (section.type === "faq") {
    return (
      <section className="cms-public-section cms-public-faq">
        <span className="eyebrow">{fields["eyebrow"] || section.title}</span>
        <h2>{title}</h2>
        {items.map((item, index) => {
          const [question, ...answer] = item.split("|");
          return <details key={`${section.id}-${index}`}><summary>{question}</summary><p>{answer.join("|").trim()}</p></details>;
        })}
      </section>
    );
  }

  if (section.type === "contact") {
    return (
      <section className="cms-public-section cms-public-contact">
        <span className="eyebrow">{fields["eyebrow"] || section.title}</span>
        <h2>{title}</h2>
        {body && <p>{body}</p>}
        {fields["email"] && <a href={`mailto:${fields["email"]}`}>{fields["email"]}</a>}
        {fields["phone"] && <a href={`tel:${fields["phone"]}`}>{fields["phone"]}</a>}
      </section>
    );
  }

  return (
    <section className={`cms-public-section cms-public-${section.type}`}>
      <span className="eyebrow">{fields["eyebrow"] || section.title}</span>
      <h2>{title}</h2>
      {body && <p>{body}</p>}
      {fields["buttonLabel"] && href && <a className="cms-public-link" href={href}>{fields["buttonLabel"]}<ArrowUpRight size={16} /></a>}
    </section>
  );
}

export function CmsPageSections({ pageId }: { pageId: string }) {
  const { pageId: currentPageId, sections } = useContext(CmsPageContext);
  if (!pageId || currentPageId !== pageId || !sections.length) return null;
  const defaults = getCmsPageDefaultSections(pageId);
  if (defaults.length) return null;
  const seededIds = new Set(defaults.map((section) => section.id));
  const additional = sections.filter((section) => !seededIds.has(section.id));
  if (!additional.length) return null;

  return <div className="cms-public-sections">{additional.map((section) => <CmsSectionPreview key={section.id} section={section} />)}</div>;
}
