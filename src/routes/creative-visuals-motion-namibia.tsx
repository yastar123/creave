import { createFileRoute } from '@tanstack/react-router';
import { ServiceVisual } from '@/components/service-visual';
import { ArrowUpRight } from 'lucide-react';
import { StudioShell, useConfiguredWhatsapp } from '@/components/studio-shell';
import { Button } from '@/components/ui/button';
import { CmsServicePageBlock, CmsText } from '@/components/cms-sections';
import { pageHead } from '@/lib/studio-utils';

const covers = [
  { label: 'Social Campaign Assets', text: 'Short-form video and motion assets made for Instagram, TikTok, Facebook and LinkedIn.' },
  { label: 'Brand Story & Explainer Videos', text: 'Simplifying your services or products through elegant motion design.' },
  { label: 'Advanced Motion Experiences', text: 'Interactive elements and motion assets designed specifically for website integration.' },
  { label: 'Custom Commercial Visuals', text: 'Premium 2D/3D motion graphics for professional presentations and campaigns.' },
  { label: 'Animated Brand Elements', text: 'Bringing your logo and brand assets to life through strategic movement.' },
];

const benefits = [
  'Stop the thumb-scroll on competitive social media feeds',
  'Increase information retention compared to static text or images',
  'Explain complex business logic quickly and clearly',
  'Project a modern, premium brand image that builds instant trust',
  'Drive higher conversion rates in your paid advertising campaigns',
];

const audience = [
  'Businesses launching new products or services in Namibia',
  'Companies looking to scale their social media engagement and reach',
  'Brands that want to simplify complex messages for their audience',
  'Marketing teams needing high-performance visual assets for ads',
];

export const Route = createFileRoute('/creative-visuals-motion-namibia')({
  head: () => pageHead('Crevora Visuals and Motion Agency Namibia — High-Impact Strategic Video Content and Motion Graphics', 'Crevora creates strategic creative visuals and motion graphics for businesses in Namibia that communicate clearly and support real marketing goals.'),
  component: CreativeVisualsMotion,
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

function CreativeVisualsMotion() {
  const whatsappUrl = useConfiguredWhatsapp();
  return <StudioShell darkHeader>
    <CmsServicePageBlock sectionId="hero" fallbackHeading={<><CmsText sectionId="hero" field="headingStart">Creative visuals &</CmsText>{" "}<CmsText sectionId="hero" field="headingAccent">motion</CmsText>{" "}<CmsText sectionId="hero" field="headingEnd">that communicate, not just decorate.</CmsText></>}><section className="inner-hero">
      <span className="eyebrow"><CmsText sectionId="hero" field="eyebrow">CREATIVE VISUALS & MOTION IN NAMIBIA</CmsText></span>
      <h1><CmsText sectionId="hero" field="headingStart">Creative visuals &</CmsText><br /><span><CmsText sectionId="hero" field="headingAccent">motion</CmsText></span> <CmsText sectionId="hero" field="headingEnd">that communicate, not just decorate.</CmsText></h1>
      <p><CmsText sectionId="hero" field="body">Strategic creative visuals and motion graphics for businesses in Namibia — high-impact assets that make people stop, pay attention, and understand.</CmsText></p>
      <div className="hero-actions">
        <Button variant="studio" asChild><a href={whatsappUrl} target="_blank" rel="noreferrer"><CmsText sectionId="hero" field="buttonLabel">Discuss your vision</CmsText> <ArrowUpRight /></a></Button>
      </div>
    </section></CmsServicePageBlock>

    <CmsServicePageBlock sectionId="visual"><ServiceVisual kind="motion" /></CmsServicePageBlock>
    <CmsServicePageBlock sectionId="intro"><section className="sm-intro section-pad">
      <div className="sm-intro-grid">
        <span className="eyebrow"><CmsText sectionId="intro" field="eyebrow">GOOD VISUALS DO MORE THAN LOOK GOOD</CmsText></span>
        <div>
          <p><CmsText sectionId="intro" field="paragraph1">Good visuals don’t just look good. They make people stop, pay attention, and understand.</CmsText></p>
          <p><CmsText sectionId="intro" field="paragraph2">In fast-moving digital environments, static content is easy to ignore. Motion and strong visuals help brands communicate messages faster, clearer, and with stronger impact.</CmsText></p>
          <p><CmsText sectionId="intro" field="paragraph3">Crevora helps businesses in Namibia turn ideas, offers, and campaigns into high-impact visual and motion assets that support real marketing goals.</CmsText></p>
        </div>
      </div>
    </section></CmsServicePageBlock>

    <CmsServicePageBlock sectionId="packages"><section className="sm-packages section-pad">
      <div className="section-heading reveal">
        <span className="eyebrow"><CmsText sectionId="packages" field="eyebrow">WHAT THIS SERVICE COVERS</CmsText></span>
        <h2><CmsText sectionId="packages" field="headingStart">Built for</CmsText><br />the <span><CmsText sectionId="packages" field="headingEnd">campaign.</CmsText></span></h2>
        <p><CmsText sectionId="packages" field="body">Each creative project is built to support specific campaign objectives, platforms, and audience behavior.</CmsText></p>
        <p>Our Creative Visual & Motion Production may include:</p>
      </div>
      <div className="sm-package-grid is-single">
        <article className="sm-package">
          <div className="sm-package-body">
            <ul>{covers.map((c, i) => <li key={c.label}><strong><CmsText sectionId="packages" field={`item${i}Title`}>{c.label}</CmsText></strong> — <CmsText sectionId="packages" field={`item${i}Body`}>{c.text}</CmsText></li>)}</ul>
          </div>
        </article>
      </div>
    </section></CmsServicePageBlock>

    <List sectionId="benefits" eyebrow="WHY MOTION MATTERS" title={<>Motion is the<br /><span><CmsText sectionId="benefits" field="headingAccent">language</CmsText></span> of engagement.</>} intro={['In today’s digital landscape, motion is the language of engagement.', 'High-quality motion graphics help you:']} items={benefits} />

    <List sectionId="audience" eyebrow="WHO THIS IS FOR" title={<>This service<br />is <span><CmsText sectionId="audience" field="headingAccent">ideal</CmsText></span> for:</>} items={audience} outro="Let’s discuss your vision and how strategic motion graphics can transform your marketing results." />

    <CmsServicePageBlock sectionId="approach"><section className="sm-faq section-pad">
      <div className="sm-faq-cta reveal">
        <p><CmsText sectionId="approach" field="body">Ready to make your brand move?</CmsText></p>
        <Button variant="studio" asChild><a href={whatsappUrl} target="_blank" rel="noreferrer"><CmsText sectionId="approach" field="buttonLabel">Chat via WhatsApp</CmsText> <ArrowUpRight /></a></Button>
      </div>
    </section></CmsServicePageBlock>
  </StudioShell>;
}
