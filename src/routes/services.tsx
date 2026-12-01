import { createFileRoute } from "@tanstack/react-router";
import { StudioShell } from "@/components/studio-shell";
import { ServicesSection, WorkSection } from "@/components/studio-sections";
import { ServiceShowcase } from "@/components/studio-signature";
import { HomeContactCta } from "@/components/home-contact-cta";
import { pageHead } from "@/lib/studio-utils";
import { CmsPageBlock, CmsText } from "@/components/cms-sections";
import { SERVICES_PAGE_SECTIONS_ENABLED } from "@/lib/home-sections";

export const Route = createFileRoute("/services")({
  head: () =>
    pageHead(
      "What We Do",
      "Explore CREVORA’s four connected services: social media marketing, brand identity, creative content and motion, and web solutions.",
    ),
  component: Services,
});

function Services() {
  return (
    <StudioShell>
      <CmsPageBlock sectionId="hero">
        <section className="inner-hero">
          <span className="eyebrow">
            <CmsText sectionId="hero" field="eyebrow">
              OUR CAPABILITIES
            </CmsText>
          </span>
          <h1>
            <CmsText sectionId="hero" field="headingStart">
              Your brand.
            </CmsText>
            <br />
            <CmsText sectionId="hero" field="headingEnd">
              Its next chapter.
            </CmsText>
          </h1>
          <p>
            <CmsText sectionId="hero" field="body">
              Strategy gives the work direction. Creativity makes it matter. Four connected
              services, one considered approach.
            </CmsText>
          </p>
        </section>
      </CmsPageBlock>
      {SERVICES_PAGE_SECTIONS_ENABLED.showcase && (
        <CmsPageBlock sectionId="showcase">
          <ServiceShowcase />
        </CmsPageBlock>
      )}
      {SERVICES_PAGE_SECTIONS_ENABLED.servicesList && (
        <CmsPageBlock sectionId="services-list">
          <ServicesSection full />
        </CmsPageBlock>
      )}
      {SERVICES_PAGE_SECTIONS_ENABLED.selectedWork && (
        <CmsPageBlock sectionId="work">
          <WorkSection />
        </CmsPageBlock>
      )}
      {SERVICES_PAGE_SECTIONS_ENABLED.contactCta && <HomeContactCta />}
    </StudioShell>
  );
}
