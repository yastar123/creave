import { Heart, MessageCircle, Play, TrendingUp, Gauge, Smartphone, Monitor, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import svcSocial from '@/assets/svc-social.webp';
import svcWeb from '@/assets/svc-web.webp';
import { useCmsPageSections } from '@/components/cms-sections';
import { SiteMedia } from '@/components/site-media';

type Kind = 'social' | 'identity' | 'motion' | 'web';

function VisualArtwork({ kind }: { kind: 'identity' | 'motion' }) {
  const artworkRef = useRef<HTMLDivElement>(null);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    if (kind !== 'motion' || !artworkRef.current) return;

    const observer = new IntersectionObserver(([entry]) => {
      setIsInView(entry.isIntersecting);
    }, { threshold: 0.1 });
    observer.observe(artworkRef.current);
    return () => observer.disconnect();
  }, [kind]);

  if (kind === 'identity') {
    return <div className="sv-main sv-art sv-art-identity">
      <div className="sv-identity-board">
        <div className="sv-identity-head">
          <span className="sv-identity-symbol"><i /><b /></span>
          <span>Identity system</span>
          <span className="sv-identity-index">01 / VISUAL</span>
        </div>
        <div className="sv-identity-grid">
          <section className="sv-id-marks">
            <span className="sv-art-label">Logo marks</span>
            <div className="sv-id-mark-variants">
              <span className="sv-id-mark sv-id-mark-color"><i /><b /></span>
              <span className="sv-id-mark sv-id-mark-dark"><i /><b /></span>
              <span className="sv-id-mark sv-id-mark-light"><i /><b /></span>
            </div>
          </section>
          <section className="sv-id-type">
            <span className="sv-art-label">Typography</span>
            <strong>Aa</strong>
            <span className="sv-id-type-hierarchy"><b>Heading</b><i /><small>Body copy</small><i /></span>
          </section>
          <section className="sv-id-palette">
            <span className="sv-art-label">Palette</span>
            <div className="sv-id-swatches">
              <i><b>#5346E8</b></i><i><b>#FF765E</b></i><i><b>#57BFA5</b></i>
              <i><b>#F0C95C</b></i><i><b>#F2EEE7</b></i>
            </div>
          </section>
          <section className="sv-id-collateral">
            <span className="sv-art-label">Print studies</span>
            <div className="sv-id-paper-stack">
              <span className="sv-id-envelope"><i /></span>
              <span className="sv-id-card"><b /><i /><i /></span>
              <span className="sv-id-label-shape"><i /></span>
            </div>
          </section>
          <section className="sv-id-spacing">
            <span className="sv-art-label">Grid & spacing</span>
            <div className="sv-id-grid-mark"><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>
            <span className="sv-id-spacing-caption">Minimum spacing</span>
          </section>
        </div>
      </div>
    </div>;
  }

  return <div ref={artworkRef} className={`sv-main sv-art sv-art-motion${isInView ? ' is-in-view' : ''}`}>
    <div className="sv-motion-composition">
      <div className="sv-motion-heading">
        <span className="sv-motion-wordmark"><i />CREATIVE / MOTION</span>
        <span className="sv-motion-tools"><span>STORYBOARD</span><i className="sv-motion-play"><Play size={12} fill="currentColor" /></i></span>
      </div>
      <div className="sv-motion-formats">
        <div className="sv-motion-format sv-format-vertical">
          <div className="sv-format-art sv-motion-scene sv-motion-scene-vertical">
            <span className="sv-motion-scene-kicker">PRODUCT STUDY</span>
            <i className="sv-motion-light" />
            <i className="sv-motion-platform" />
            <span className="sv-motion-product sv-motion-bottle"><i /><b /><em /></span>
            <span className="sv-motion-lockup"><i /><i /></span>
          </div>
          <span className="sv-format-label">9:16 <small>REELS</small></span>
        </div>
        <div className="sv-motion-format sv-format-square">
          <div className="sv-format-art sv-motion-scene sv-motion-scene-square">
            <span className="sv-motion-scene-kicker">PACKAGING STUDY</span>
            <i className="sv-motion-light" />
            <i className="sv-motion-platform" />
            <span className="sv-motion-product sv-motion-box"><i /><b /><em /></span>
            <span className="sv-motion-product sv-motion-bottle"><i /><b /><em /></span>
            <span className="sv-motion-lockup"><i /><i /></span>
          </div>
          <span className="sv-format-label">1:1 <small>FEED</small></span>
        </div>
        <div className="sv-motion-format sv-format-wide">
          <div className="sv-format-art sv-motion-scene sv-motion-scene-wide">
            <span className="sv-motion-scene-kicker">CAMPAIGN FRAME</span>
            <i className="sv-motion-light" />
            <i className="sv-motion-platform" />
            <span className="sv-motion-lockup"><i /><i /><i /></span>
            <span className="sv-motion-product sv-motion-bottle"><i /><b /><em /></span>
          </div>
          <span className="sv-format-label">16:9 <small>FILM</small></span>
        </div>
      </div>
      <div className="sv-motion-timeline">
        <div className="sv-motion-timeline-head"><span>EDIT TIMELINE</span><span className="sv-motion-time">00:12:08</span></div>
        <div className="sv-motion-track-stack">
          <span className="sv-motion-track-name">VIDEO</span>
          <div className="sv-motion-track sv-track-video"><i /><i /><i /><i /><i /></div>
          <span className="sv-motion-track-name">TYPE</span>
          <div className="sv-motion-track sv-track-type"><i /><i /><i /></div>
          <span className="sv-motion-track-name">SOUND</span>
          <div className="sv-motion-track sv-track-sound"><i /></div>
          <b className="sv-motion-playhead" />
        </div>
        <div className="sv-motion-progress"><i /></div>
      </div>
    </div>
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
