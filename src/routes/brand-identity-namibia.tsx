import { createFileRoute } from '@tanstack/react-router';
import { ServiceVisual } from '@/components/service-visual';
import { ArrowUpRight } from 'lucide-react';
import { StudioShell, useConfiguredWhatsapp } from '@/components/studio-shell';
import { Button } from '@/components/ui/button';
import { CmsServicePageBlock, CmsText } from '@/components/cms-sections';
import { pageHead } from '@/lib/studio-utils';

const covers = [
  'Brand positioning & core brand narrative',
  'Brand purpose, values, and tone of voice',
  'Logo system (primary, secondary, variations)',
  'Color palette & typography direction',
  'Visual identity framework',
  'Brand usage & consistency guidelines',
  'Applications for digital, social media, and website use',
  'Scalable identity system for future growth',
];

const benefits = [
  'Build trust faster with your audience',
  'Look professional and credible at first glance',
  'Stand out in competitive markets',
  'Create consistency across teams and platforms',
  'Support marketing, content, and sales efforts',
  'Grow without constantly redesigning or rebranding',
];

const audience = [
  'Businesses building a serious long-term brand',
  'Companies preparing to scale or expand',
  'Brands struggling with inconsistent visuals and messaging',
  'Founders who want clarity, not guesswork',
  'Businesses tired of redesigning without real direction',
];

export const Route = createFileRoute('/brand-identity-namibia')({
  head: () => pageHead('Crevora Strategic Branding Agency Namibia — Comprehensive Visual Identity and Brand Authority', 'Crevora helps businesses in Namibia build clear, consistent, and scalable brand identity systems that support long-term growth.'),
  component: BrandIdentity,
});

function List({ sectionId, eyebrow, title, intro, items, outro }: { sectionId: string; eyebrow: string; title: React.ReactNode; intro?: string[]; items: string[]; outro?: string }) {
  return <CmsServicePageBlock sectionId={sectionId}><section className={`sm-packages service-${sectionId} section-pad`}>
    <div className="section-heading reveal">
      <span className="eyebrow"><CmsText sectionId={sectionId} field="eyebrow">{eyebrow}</CmsText></span>
      <h2>{title}</h2>
      {intro?.map((p, i) => <p key={p}><CmsText sectionId={sectionId} field={`paragraph${i}`}>{p}</CmsText></p>)}
    </div>
    <div className="sm-package-grid is-single">
      <article className="sm-package">
        <div className="sm-package-body">
          <ul>{items.map((f, i) => <li key={f}><CmsText sectionId={sectionId} field={`item${i}`}>{f}</CmsText></li>)}</ul>
        </div>
      </article>
    </div>
    {outro && <div className="sm-faq-cta reveal"><p><CmsText sectionId={sectionId} field="outro">{outro}</CmsText></p></div>}
  </section></CmsServicePageBlock>;
}

function BrandIdentity() {
  const whatsappUrl = useConfiguredWhatsapp();
  return <StudioShell darkHeader>
    <CmsServicePageBlock sectionId="hero" fallbackHeading={<><CmsText sectionId="hero" field="headingStart">Visual brand</CmsText>{" "}<CmsText sectionId="hero" field="headingAccent">identity</CmsText>{" "}<CmsText sectionId="hero" field="headingEnd">for business.</CmsText></>}><section className="inner-hero">
      <span className="eyebrow"><CmsText sectionId="hero" field="eyebrow">VISUAL BRAND IDENTITY IN NAMIBIA</CmsText></span>
      <h1><CmsText sectionId="hero" field="headingStart">Visual brand</CmsText><br /><CmsText asSpan sectionId="hero" field="headingAccent">identity</CmsText> <CmsText sectionId="hero" field="headingEnd">for business.</CmsText></h1>
      <p><CmsText sectionId="hero" field="body">Crevora helps businesses in Namibia build clear, consistent, and scalable brand identity systems that support long-term growth.</CmsText></p>
      <div className="hero-actions">
        <Button variant="studio" asChild><a href={whatsappUrl} target="_blank" rel="noreferrer"><CmsText sectionId="hero" field="buttonLabel">Request a private discussion</CmsText> <ArrowUpRight /></a></Button>
      </div>
    </section></CmsServicePageBlock>

    <CmsServicePageBlock sectionId="visual"><ServiceVisual kind="identity" /></CmsServicePageBlock>
    <CmsServicePageBlock sectionId="intro"><section className="sm-intro section-pad">
      <div className="sm-intro-grid">
        <span className="eyebrow"><CmsText sectionId="intro" field="eyebrow">CREVORA — STRATEGIC CREATIVE AGENCY</CmsText></span>
        <div>
          <p><CmsText sectionId="intro" field="paragraph1">A strong brand identity is not just about logos or colors.</CmsText></p>
          <p><CmsText sectionId="intro" field="paragraph2">It is a strategic foundation that shapes how your business is perceived, trusted, and remembered across every touchpoint.</CmsText></p>
        </div>
      </div>
    </section></CmsServicePageBlock>

    <List sectionId="coverage" eyebrow="WHAT THIS SERVICE COVERS" title={<><CmsText sectionId="coverage" field="headingStart">Built around</CmsText><br /><CmsText separatorAfter=" " sectionId="coverage" field="headingMiddle">your</CmsText><CmsText asSpan sectionId="coverage" field="headingAccent">goals.</CmsText></>} intro={['Every brand identity project is built around your business goals, market position, and growth stage.', 'This is not a one-size-fits-all solution.']} items={covers} outro="Every element is crafted to support how your brand operates and grows." />

    <List sectionId="benefits" eyebrow="WHY BRAND IDENTITY MATTERS" title={<>Clarity, consistency,<br /><CmsText asSpan sectionId="benefits" field="headingAccent">repetition.</CmsText></>} intro={['Strong brands are not built by visuals alone.', 'They are built through clarity, consistency, and repetition.', 'A well-defined brand identity helps you:']} items={benefits} />

    <List sectionId="audience" eyebrow="WHO THIS IS FOR" title={<>This service<br />is <CmsText asSpan sectionId="audience" field="headingAccent">ideal</CmsText> for:</>} items={audience} outro="If your brand feels unclear, inconsistent, or easily forgotten, a brand identity system creates the structure you need." />

    <CmsServicePageBlock sectionId="approach"><section className="sm-faq section-pad">
      <div className="sm-faq-cta reveal">
        <p><CmsText sectionId="approach" field="body">Ready to build a brand that lasts?</CmsText></p>
        <Button variant="studio" asChild><a href={whatsappUrl} target="_blank" rel="noreferrer"><CmsText sectionId="approach" field="buttonLabel">Chat via WhatsApp</CmsText> <ArrowUpRight /></a></Button>
      </div>
    </section></CmsServicePageBlock>
  </StudioShell>;
}
