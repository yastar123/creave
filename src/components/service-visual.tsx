import { Heart, MessageCircle, Play, TrendingUp, Gauge, Smartphone, Monitor, Search } from 'lucide-react';
import svcSocial from '@/assets/svc-social.webp';
import svcWeb from '@/assets/svc-web.webp';
import { useCmsPageSections } from '@/components/cms-sections';
import { SiteMedia } from '@/components/site-media';

type Kind = 'social' | 'identity' | 'motion' | 'web';

function VisualArtwork({ kind }: { kind: 'identity' | 'motion' }) {
  if (kind === 'identity') {
    return <div className="sv-main sv-art sv-art-identity">
      <div className="sv-identity-board">
        <span className="sv-identity-grid" />
        <span className="sv-identity-seal" />
        <span className="sv-identity-type"><i /><i /></span>
        <span className="sv-identity-bars"><i /><i /><i /></span>
        <span className="sv-identity-block" />
      </div>
    </div>;
  }

  return <div className="sv-main sv-art sv-art-motion">
    <div className="sv-motion-frame"><i /><b /></div>
    <div className="sv-motion-square"><i /></div>
    <div className="sv-motion-strip">{Array.from({ length: 10 }).map((_, i) => <i key={i} />)}</div>
  </div>;
}

/** Visual showcase that illustrates each service with themed floating UI elements. */
export function ServiceVisual({ kind }: { kind: Kind }) {
  const sections = useCmsPageSections();
  const visual = sections.find(section => section.id === 'visual')?.fields;
  const image = visual?.["image"]?.trim() || undefined;
  const video = visual?.["video"]?.trim() || undefined;
  const alt = visual?.["imageAlt"] || `${kind} service visual`;
  const fallbackImage = kind === 'social' ? svcSocial : kind === 'web' ? svcWeb : undefined;
  const mainMedia = (kind === 'identity' || kind === 'motion') && !image && !video
    ? <VisualArtwork kind={kind} />
    : <SiteMedia className="sv-main" src={image || fallbackImage} video={video} alt={alt} />;

  return <section className={`sv-section sv-${kind}`} aria-hidden="true">
    <div className="sv-stage">
      {kind === 'social' && <>
        {mainMedia}
        <div className="sv-chip sv-pos-1"><Heart size={16} fill="currentColor" /> 12.4K likes</div>
        <div className="sv-chip sv-pos-2"><MessageCircle size={16} /> “Saw this, need it.”</div>
        <div className="sv-card sv-pos-3"><span className="sv-label">Reach · 30 days</span><strong>+214%</strong><span className="sv-bars">{[30, 45, 38, 60, 72, 66, 90].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</span></div>
        <div className="sv-chip sv-dark sv-pos-4"><Play size={14} fill="currentColor" /> Reel · 0:15</div>
        <div className="sv-tagrow sv-pos-5"><span>#strategy</span><span>#reels</span><span>#tiktok</span></div>
      </>}
      {kind === 'identity' && <>
        {mainMedia}
        <div className="sv-card sv-pos-1"><span className="sv-label">Palette</span><span className="sv-swatches"><i className="sw-ink" /><i className="sw-grey" /><i className="sw-line" /><i className="sw-paper" /></span></div>
        <div className="sv-card sv-type sv-pos-3"><span className="sv-label">Typeface</span><strong>Aa</strong><span>Geist · Display</span></div>
        <div className="sv-chip sv-dark sv-pos-2">✺ Logo system</div>
        <div className="sv-chip sv-pos-4">Guidelines · 48 pp</div>
      </>}
      {kind === 'motion' && <>
        {mainMedia}
        <div className="sv-chip sv-dark sv-pos-1"><span className="sv-rec" /> REC 00:00:24</div>
        <div className="sv-card sv-timeline sv-pos-3"><span className="sv-label">Timeline · 4K / 25fps</span><span className="sv-track">{Array.from({ length: 8 }).map((_, i) => <i key={i} />)}<b /></span></div>
        <div className="sv-chip sv-pos-2"><Play size={14} fill="currentColor" /> Motion graphics</div>
        <div className="sv-chip sv-pos-4">9:16 · 1:1 · 16:9</div>
      </>}
      {kind === 'web' && <>
        {mainMedia}
        <div className="sv-card sv-pos-1"><span className="sv-label"><Gauge size={14} /> Performance</span><strong>98</strong></div>
        <div className="sv-chip sv-pos-2"><Search size={14} /> SEO ready</div>
        <div className="sv-chip sv-dark sv-pos-4"><Monitor size={14} /> <Smartphone size={14} /> Responsive</div>
        <div className="sv-card sv-pos-3"><span className="sv-label"><TrendingUp size={14} /> Inquiries</span><strong>+3.1×</strong></div>
      </>}
    </div>
  </section>;
}
