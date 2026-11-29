import { createFileRoute, Link } from '@tanstack/react-router';
import { StudioShell } from '@/components/studio-shell';
import { StackedWork } from '@/components/studio-signature';
import { ProcessSection, JournalSection } from '@/components/studio-sections';
import { IndustryTabs, StatsBlock } from '@/components/luminous-home';
import { BoldHero, BoldServices, BoldTrusted, BoldWhy } from '@/components/home-bold';
import { CmsPageBlock } from '@/components/cms-sections';
import { pageHead } from '@/lib/studio-utils';
import { HOME_SECTIONS_ENABLED } from '@/lib/home-sections';
import { useConfiguredWhatsapp } from '@/components/studio-shell';
import { ArrowUpRight, MessageCircle } from 'lucide-react';

export const Route = createFileRoute('/')({
  head: () => {
    const head = pageHead('Social Media, Branding & Creative Studio in Namibia', 'CREVORA is an independent creative agency in Windhoek, Namibia. We bring together social media strategy, branding, content and digital experiences.');
    return { meta: head.meta.filter(tag => tag.property !== 'og:image' && tag.name !== 'twitter:image') };
  },
  component: Index,
});

function Index() {
  return <StudioShell darkHeader>
    <div className="lh-page">
      <CmsPageBlock sectionId="hero"><BoldHero /></CmsPageBlock>
      <CmsPageBlock sectionId="services"><BoldServices /></CmsPageBlock>
      {HOME_SECTIONS_ENABLED.trustedBy && <CmsPageBlock sectionId="trusted"><BoldTrusted /></CmsPageBlock>}
      {HOME_SECTIONS_ENABLED.industryTabs && <CmsPageBlock sectionId="industries"><IndustryTabs /></CmsPageBlock>}
      {HOME_SECTIONS_ENABLED.stats && <CmsPageBlock sectionId="stats"><StatsBlock /></CmsPageBlock>}
      {HOME_SECTIONS_ENABLED.selectedWork && <CmsPageBlock sectionId="work"><StackedWork /></CmsPageBlock>}
      {HOME_SECTIONS_ENABLED.whyCrevora && <CmsPageBlock sectionId="why"><BoldWhy /></CmsPageBlock>}
      {HOME_SECTIONS_ENABLED.process && <CmsPageBlock sectionId="process"><ProcessSection /></CmsPageBlock>}
      {HOME_SECTIONS_ENABLED.journal && <CmsPageBlock sectionId="journal"><JournalSection /></CmsPageBlock>}
      <HomeContactCta />
    </div>
  </StudioShell>;
}

function HomeContactCta() {
  const whatsappUrl = useConfiguredWhatsapp();
  return <section className="hv-home-contact hv-dark" aria-labelledby="hv-home-contact-title">
    <div>
      <span className="hv-eyebrow">Start a conversation</span>
      <h2 id="hv-home-contact-title">Have a project in mind?</h2>
    </div>
    <div className="hv-home-contact-actions">
      <Link className="hv-btn hv-btn-light" to="/contact">Contact us <ArrowUpRight size={18} /></Link>
      <a className="hv-btn hv-btn-ghost" href={whatsappUrl} target="_blank" rel="noreferrer"><MessageCircle size={18} /> WhatsApp</a>
    </div>
  </section>;
}
