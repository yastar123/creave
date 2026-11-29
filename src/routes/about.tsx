import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowUpRight } from 'lucide-react';
import { StudioShell } from '@/components/studio-shell';
import { Button } from '@/components/ui/button';
import { CmsPageBlock, CmsText } from '@/components/cms-sections';
import { pageHead } from '@/lib/studio-utils';

const direction = [
  ['Our Direction', 'We exist to help Namibian businesses move beyond noise and into authority. Our direction is clear: build brands that are trusted, chosen, and remembered in the digital space.'],
  ['Our Focus', 'We focus on strategy-led creativity. From Social Media 360 management to content-driven branding and digital execution, every decision we make supports long-term brand growth rather than short-term attention or empty metrics.'],
  ['Collaborate with Us', 'We collaborate with businesses that value clarity, strategy, and long-term growth. From strategic content to modern creative experiences, everything we create is designed to move brands forward with purpose.'],
];

export const Route = createFileRoute('/about')({
  head: () => pageHead('About Crevora — Strategic Creative Agency in Namibia', 'Crevora is a strategic creative agency built around content-led strategy, helping Namibian businesses lead through digital authority, trust, and long-term growth.'),
  component: About,
});

function About() {
  return <StudioShell darkHeader>
    <CmsPageBlock sectionId="hero"><section className="inner-hero">
      <h1><CmsText sectionId="hero" field="headlineStart">Building Brands</CmsText>{' '}<CmsText sectionId="hero" field="headlineAccent">People Trust,</CmsText>{' '}<CmsText sectionId="hero" field="headlineEnd">Remember, and Choose</CmsText></h1>
      <h2 className="about-hero-statement"><CmsText sectionId="hero" field="body">Branding isn’t about being loud. It’s about clarity, consistency, and being the brand people choose when it matters.</CmsText></h2>
    </section></CmsPageBlock>

    <CmsPageBlock sectionId="intro"><section className="sm-intro section-pad">
      <div className="sm-intro-grid">
        <span className="eyebrow"><CmsText sectionId="intro" field="eyebrow">WHO WE ARE</CmsText></span>
        <div>
          <p><strong><CmsText sectionId="intro" field="paragraph1">Crevora is a strategic creative agency built around content-led strategy, helping businesses lead through digital authority.</CmsText></strong></p>
          <p><CmsText sectionId="intro" field="paragraph2">In today’s Namibian digital space, many businesses are visible, but very few are truly chosen. Brands post consistently, chase trends, and invest in content, yet still struggle to earn trust, be remembered, or convert attention into real business outcomes.</CmsText></p>
          <p><CmsText sectionId="intro" field="paragraph3">At Crevora, we believe branding is not about being loud. It’s about being clear, consistent, and intentional. Instead of chasing short-term visibility, we focus on one core outcome: helping brands establish authority, shape perception, and communicate clearly with the audience that actually matters.</CmsText></p>
          <p><CmsText sectionId="intro" field="paragraph4">We don’t build content for attention. We build content for trust, recall, and long-term growth.</CmsText></p>
        </div>
      </div>
    </section></CmsPageBlock>

    <CmsPageBlock sectionId="direction"><section className="approach-section">
      <div className="approach-copy reveal">
        <h2><CmsText sectionId="direction" field="headlineStart">Ready to Build Authority, Not Just Attention?</CmsText></h2>
        <Button variant="studioLight" asChild><Link to="/contact"><CmsText sectionId="direction" field="buttonLabel">Start a Private Discussion</CmsText> <ArrowUpRight /></Link></Button>
        <div className="approach-pillars">{direction.map(([t, d], i) => <div key={t}><strong><CmsText sectionId="direction" field={`item${i}Title`}>{t}</CmsText></strong><span><CmsText sectionId="direction" field={`item${i}Body`}>{d}</CmsText></span></div>)}</div>
      </div>
    </section></CmsPageBlock>
  </StudioShell>;
}
