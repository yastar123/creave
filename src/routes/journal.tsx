import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { StudioShell } from '@/components/studio-shell';
import { Button } from '@/components/ui/button';
import { formatDate, noindexPageHead } from '@/lib/studio-utils';
import { useSiteContent } from '@/lib/site-content-context';
import { CmsPageBlock, CmsText } from '@/components/cms-sections';
import { SiteMedia } from '@/components/site-media';
import { useCmsPageSections } from '@/components/cms-sections';
import { parseCmsMediaOverrides, resolveCmsMedia } from '@/lib/cms-media-overrides';
import { HIDDEN_ROUTE_LINKS_ENABLED } from '@/lib/home-sections';

const PER_PAGE = 6;
type Search = { category?: string | undefined; page?: number | undefined };

export const Route = createFileRoute('/journal')({
  validateSearch: (s: Record<string, unknown>): Search => ({
    category: typeof s['category'] === 'string' && s['category'].length <= 120 ? s['category'] : undefined,
    page: Number(s['page']) > 1 ? Math.floor(Number(s['page'])) : undefined,
  }),
  head: () => noindexPageHead('Journal — Ideas Worth Sharing', 'Perspectives from CREVORA on social media strategy, brand identity and creative content for businesses in Namibia.'),
  component: Journal,
});

function Journal() {
  const { category, page = 1 } = Route.useSearch();
  const { articles } = useSiteContent();
  const sections = useCmsPageSections();
  const overrides = parseCmsMediaOverrides(sections.find(section => section.id === 'articles')?.fields["mediaItems"]);
  const journalCategories = Array.from(new Set(articles.map((article) => article.category)));
  const filtered = category ? articles.filter(a => a.category === category) : articles;
  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const current = Math.min(page, pages);
  const list = filtered.slice((current - 1) * PER_PAGE, current * PER_PAGE)
    .map(article => resolveCmsMedia(article, [article.slug, article.title], overrides));

  return <StudioShell>
    <CmsPageBlock sectionId="hero"><section className="inner-hero"><span className="eyebrow">THINKING OUT LOUD</span><h1><CmsText sectionId="hero" field="headingStart">Ideas worth</CmsText><br /><CmsText sectionId="hero" field="headingEnd">a closer look.</CmsText></h1><p><CmsText sectionId="hero" field="body">Observations, useful questions and fresh perspectives on building brands that connect.</CmsText></p></section></CmsPageBlock>
    <CmsPageBlock sectionId="articles"><section className="journal-section section-pad">
      <nav className="journal-filters" aria-label="Article categories">
        {HIDDEN_ROUTE_LINKS_ENABLED
          ? <Link to="/journal" search={{}} className="journal-filter" data-active={!category}>All</Link>
          : <span className="journal-filter" data-active={!category}>All</span>}
        {journalCategories.map(c => HIDDEN_ROUTE_LINKS_ENABLED
          ? <Link key={c} to="/journal" search={{ category: c }} className="journal-filter" data-active={category === c}>{c}</Link>
          : <span key={c} className="journal-filter" data-active={category === c}>{c}</span>)}
      </nav>
      {list.length === 0 ? <p className="journal-empty">No articles in this category yet.</p> :
        <div className="journal-grid">{list.map(a => <article className="journal-item" key={a.slug}>
          {HIDDEN_ROUTE_LINKS_ENABLED
            ? <Link to="/journal/$slug" params={{ slug: a.slug }} className="journal-cover" tabIndex={-1} aria-hidden="true"><SiteMedia src={a.image} video={a.video} alt="" loading="lazy" /></Link>
            : <div className="journal-cover" aria-hidden="true"><SiteMedia src={a.image} video={a.video} alt="" loading="lazy" /></div>}
          <div className="journal-meta"><span>{a.category}</span><time dateTime={a.date}>{formatDate(a.date)}</time></div>
          {HIDDEN_ROUTE_LINKS_ENABLED
            ? <Button variant="nav" className="journal-title" asChild><Link to="/journal/$slug" params={{ slug: a.slug }}>{a.title}<ArrowUpRight /></Link></Button>
            : <h2 className="journal-title">{a.title}</h2>}
          <p className="journal-excerpt">{a.excerpt}</p>
        </article>)}</div>}
      {pages > 1 && <nav className="journal-pagination" aria-label="Pagination">
        {current > 1 && HIDDEN_ROUTE_LINKS_ENABLED
          ? <Link to="/journal" search={{ category, page: current - 1 }} aria-label="Previous page"><ArrowLeft size={16} /> Previous</Link>
          : current > 1 ? <span>Previous</span> : <span />}
        <span>Page {current} of {pages}</span>
        {current < pages && HIDDEN_ROUTE_LINKS_ENABLED
          ? <Link to="/journal" search={{ category, page: current + 1 }} aria-label="Next page">Next <ArrowRight size={16} /></Link>
          : current < pages ? <span>Next</span> : <span />}
      </nav>}
    </section></CmsPageBlock>
  </StudioShell>;
}
