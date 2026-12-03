import { SocialIcon } from '@/components/social-icon';
import { Link, useLocation, useRouteContext } from '@tanstack/react-router';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight, ChevronDown, Menu, X, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StudioMotion } from '@/components/studio-motion';
import { StudioFx } from '@/components/studio-fx';
import { StudioChoreography } from '@/components/studio-choreography';
import { CmsPageContent, CmsPageSections } from '@/components/cms-sections';
import { usePublicCmsGlobals, type CmsGlobals } from '@/lib/cms-client';
import { defaultCmsGlobals } from '@/lib/cms-shared';
import { CMS_PREVIEW_MESSAGE, isCmsPreviewFrame, isCmsPreviewUpdate } from '@/lib/cms-preview';
import { useSiteContent } from '@/lib/site-content-context';
import { resolveSocialProfiles } from '@/lib/social-profile-links';
import { SiteMedia } from '@/components/site-media';
import { services as defaultServices } from '@/lib/studio-content';
import { HIDDEN_ROUTE_LINKS_ENABLED, SERVICE_MENU_EXTRA_LINK_ENABLED } from '@/lib/home-sections';

export const whatsapp = 'https://wa.me/264815781719?text=Hi%20CREVORA%2C%20I%27d%20love%20to%20talk%20about%20my%20brand.';
const nav = [
  { title: 'Home', to: '/' },
  { title: 'Services', to: '/services' },
  { title: 'About', to: '/about' },
  { title: 'Contact', to: '/contact' },
] as const;
const footerNav = [
  { title: 'Home', to: '/' },
  { title: 'Services', to: '/services' },
  { title: 'About', to: '/about' },
  { title: 'Contact', to: '/contact' },
] as const;
const requiredLegalNav = [
  { title: 'Privacy Policy', to: '/privacy-policy' },
  { title: 'Terms', to: '/terms' },
] as const;
const StudioGlobalsContext = createContext<CmsGlobals | null>(null);

export function useStudioGlobals() {
  const previewGlobals = useContext(StudioGlobalsContext);
  const publicGlobals = usePublicCmsGlobals().data?.globals;
  return previewGlobals ?? publicGlobals ?? defaultCmsGlobals;
}

export function useConfiguredWhatsapp() {
  const { settings } = useStudioGlobals();
  const configured = settings['whatsapp']?.trim() ?? '';
  return /^https?:\/\//i.test(configured) ? configured : whatsapp;
}

function lines(value: string | undefined) {
  return (value ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function parseLinks(value: string | undefined, fallback: readonly { title: string; to: string }[]) {
  const parsed = lines(value)
    .map((line) => {
      const [title, to] = line.split('|').map((part) => part?.trim());
      return title && to && (to.startsWith('/') || /^https?:\/\//i.test(to)) ? { title, to } : null;
    })
    .filter((item): item is { title: string; to: string } => item !== null);
  return parsed.length ? parsed : fallback;
}

function isHiddenRouteLink(to: string) {
  if (HIDDEN_ROUTE_LINKS_ENABLED) return false;
  let destination = to;
  if (/^https?:\/\//i.test(destination)) {
    try {
      const url = new URL(destination);
      if (!["crevora.co", "www.crevora.co"].includes(url.hostname)) return false;
      destination = url.pathname;
    } catch {
      return false;
    }
  }
  const path = destination.split(/[?#]/, 1)[0] ?? '';
  return /^\/(?:work(?:\/|$)|journal(?:\/|$)|social-media-portfolio(?:\/|$))/.test(path);
}

function withRequiredLinks(
  configured: readonly { title: string; to: string }[],
  required: readonly { title: string; to: string }[],
) {
  const links = configured.filter((item) => !isHiddenRouteLink(item.to));
  for (const item of required) {
    if (!links.some((link) => link.to === item.to)) links.push(item);
  }
  return links;
}

function cmsPageId(pathname: string) {
  if (pathname.startsWith('/journal/')) return 'journal-articles';
  if (pathname.startsWith('/work/')) return 'case-studies';
  if (pathname.startsWith('/pages/')) {
    const slug = pathname.slice('/pages/'.length).replace(/\/+$/, '');
    if (slug && !slug.includes('/')) return `custom-route-${slug}`;
  }
  const direct = {
    '/': 'home',
    '/about': 'about',
    '/services': 'services',
    '/social-media-management-namibia': 'social-media-management',
    '/brand-identity-namibia': 'brand-identity',
    '/creative-visuals-motion-namibia': 'creative-visuals',
    '/web-solutions-namibia': 'web-solutions',
    '/social-media-portfolio': 'social-media-portfolio',
    '/work': 'work',
    '/journal': 'journal',
    '/contact': 'contact',
    '/privacy-policy': 'privacy-policy',
    '/terms': 'terms',
    '/maintenance': 'maintenance',
  } as Record<string, string>;
  return direct[pathname] ?? '';
}

export function StudioShell({ children, darkHeader = false }: { children: ReactNode; darkHeader?: boolean }) {
  const { initialCmsGlobals } = useRouteContext({ from: "__root__" });
  const { services, socials, legalLinks } = useSiteContent();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [previewGlobals, setPreviewGlobals] = useState<CmsGlobals | null>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const location = useLocation();
  const publicGlobals = usePublicCmsGlobals().data?.globals;
  const pageId = cmsPageId(location.pathname);
  const headerUsesDarkHero = darkHeader || [
    '/',
    '/about',
    '/contact',
    '/social-media-management-namibia',
    '/brand-identity-namibia',
    '/creative-visuals-motion-namibia',
    '/web-solutions-namibia',
  ].includes(location.pathname);
  const cmsGlobals = previewGlobals ?? publicGlobals ?? initialCmsGlobals ?? defaultCmsGlobals;
  const settings = cmsGlobals.settings;
  const logo = settings['logo'] && ((settings['logo'].startsWith('/') && !settings['logo'].startsWith('//')) || /^https?:\/\//i.test(settings['logo'])) ? settings['logo'] : '/crevora-logo.png';
  const configuredWhatsapp = settings['whatsapp'] ?? '';
  const whatsappLink = /^https?:\/\//i.test(configuredWhatsapp) ? configuredWhatsapp : whatsapp;
  const serviceMenu = defaultServices.map((defaultService, index) => {
    const service = services.find((item) => item.to === defaultService.to) ?? defaultService;
    return {
      index: String(index + 1).padStart(2, '0'),
      title: service.title,
      note: service.menuNote,
      to: service.to,
    };
  });
  const navItems = nav;
  const mobileNavItems = nav;
  const headerNote = (cmsGlobals.navbar['studioNote'] || 'Independent minds.\nIntentional work.').split('\n');
  const footerLinks = withRequiredLinks(
    parseLinks(cmsGlobals.footer['links'], []),
    footerNav,
  );
  const legalFooterLinks = withRequiredLinks(
    parseLinks(cmsGlobals.footer['legalLinks'], legalLinks),
    requiredLegalNav,
  );
  const renderedSocialLinks = resolveSocialProfiles(socials, cmsGlobals.footer['socialLinks']);
  const openServices = () => {
    window.clearTimeout(closeTimer.current);
    setServicesOpen(true);
  };
  const closeServices = () => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setServicesOpen(false), 140);
  };
  useEffect(() => () => window.clearTimeout(closeTimer.current), []);
  useEffect(() => {
    setServicesOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isCmsPreviewFrame()) return;
    const onMessage = (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      if (!isCmsPreviewUpdate(event.data) || event.data.pageId !== pageId || !event.data.globals) return;
      setPreviewGlobals(event.data.globals);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [pageId]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    // Auto-tag repeated cards/images so every page gets staggered entrances, not only hand-marked blocks.
    const auto = document.querySelectorAll<HTMLElement>('main section h2, main .service-item, main .process-step, main .journal-item, main .sm-package, main .sm-faq-item, main img');
    auto.forEach((el) => {
      if (el.closest('.home-hero, .reveal:not(.is-visible)') && !el.matches('img')) return;
      if (el.matches('img')) {
        if (!el.closest('.home-hero')) el.parentElement?.classList.add('img-reveal');
        return;
      }
      el.classList.add('reveal');
      const siblings = el.parentElement ? Array.from(el.parentElement.children) : [];
      el.style.setProperty('--d', `${Math.min(siblings.indexOf(el), 6) * 80}ms`);
    });
    const items = document.querySelectorAll('.reveal, .img-reveal');
    let io: IntersectionObserver | undefined;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
      io = new IntersectionObserver(
        (entries) =>
          entries.forEach((e) => {
            if (e.isIntersecting) {
              e.target.classList.add('is-visible');
              io?.unobserve(e.target);
            }
          }),
        { rootMargin: '0px 0px -8% 0px' },
      );
      document.documentElement.classList.add('reveal-enhanced');
      items.forEach((el) => io?.observe(el));
    }
    const bar = document.querySelector<HTMLElement>('.scroll-progress');
    const onScroll = () => {
      if (!bar) return;
      const h = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      io?.disconnect();
      document.documentElement.classList.remove('reveal-enhanced');
      window.removeEventListener('scroll', onScroll);
    };
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const overlay = document.querySelector<HTMLElement>('.menu-overlay');
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
      if (event.key !== 'Tab' || !overlay) return;
      const elements = Array.from(overlay.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'));
      const first = elements[0];
      const last = elements.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener('keydown', key);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', key);
    };
  }, [open]);

  return (
    <StudioGlobalsContext.Provider value={cmsGlobals}>
      <div className="studio-site">
        <StudioMotion pathname={location.pathname} />
        <StudioFx pathname={location.pathname} settings={settings} />
        <StudioChoreography pathname={location.pathname} />
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <header className={`studio-header ${headerUsesDarkHero ? 'on-dark' : ''} ${scrolled ? 'is-scrolled' : ''} ${servicesOpen ? 'menu-open' : ''}`} data-scrolled={scrolled || undefined}>
          <Link to="/" className="wordmark" aria-label="CREVORA home">
            <img
              className="brand-logo"
              src={logo}
              alt="CREVORA"
              width={700}
              height={115}
              onError={(event) => {
                if (event.currentTarget.getAttribute('src') !== '/crevora-logo.png') event.currentTarget.src = '/crevora-logo.png';
              }}
            />
          </Link>
          <span className="header-studio-note">
            {headerNote.map((line, index) => (
              <span key={`${line}-${index}`}>
                {line}
                {index < headerNote.length - 1 && <br />}
              </span>
            ))}
          </span>
          <nav className="desktop-nav" aria-label="Main navigation">
            {navItems.map((item) =>
              item.to === '/services' ? (
                <div
                  key={item.to}
                  className={`nav-services ${servicesOpen ? 'is-open' : ''}`}
                  onMouseEnter={openServices}
                  onMouseLeave={closeServices}
                  onFocusCapture={openServices}
                  onBlurCapture={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) closeServices();
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') setServicesOpen(false);
                  }}
                >
                  <Button variant="nav" asChild>
                    <Link to="/services" aria-current={location.pathname === item.to ? 'page' : undefined} aria-expanded={servicesOpen} aria-haspopup="true">
                      <span className="roll" data-text={item.title}>
                        <span className="roll-label">{item.title}</span>
                      </span>
                      <ChevronDown className="nav-caret" />
                    </Link>
                  </Button>
                  <div className="services-menu" role="group" aria-label="Service pages">
                    <ul className="services-menu-list">
                      {serviceMenu.map((entry) => (
                        <li key={entry.to}>
                          <Link to={entry.to} onClick={() => setServicesOpen(false)}>
                            <span className="services-menu-index">{entry.index}</span>
                            <span className="services-menu-text">
                              <strong>{entry.title}</strong>
                              <span>{entry.note}</span>
                            </span>
                            <ArrowUpRight size={16} />
                          </Link>
                        </li>
                      ))}
                    </ul>
                    {SERVICE_MENU_EXTRA_LINK_ENABLED && (
                      <Link className="services-menu-all" to="/services" onClick={() => setServicesOpen(false)}>
                        {cmsGlobals.navbar['servicesMenuAllLabel'] || 'Explore all services'} <ArrowUpRight size={14} />
                      </Link>
                    )}
                  </div>
                </div>
              ) : (
                <Button key={item.to} variant="nav" asChild>
                  <a href={item.to} aria-current={location.pathname === item.to ? 'page' : undefined}>
                    <span className="roll" data-text={item.title}>
                      <span className="roll-label">{item.title}</span>
                    </span>
                    {item.to === '/contact' && <ArrowUpRight size={14} />}
                  </a>
                </Button>
              ),
            )}
          </nav>
          <Button className="mobile-menu-toggle" variant="nav" size="icon" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
            <Menu />
          </Button>
        </header>
        {open && (
          <div className="menu-overlay" role="dialog" aria-modal="true" aria-label="Navigation menu">
            <div className="menu-top">
              <Link to="/" className="wordmark" onClick={() => setOpen(false)}>
                <img
                  className="brand-logo"
                  src={logo}
                  alt="CREVORA"
                  width={700}
                  height={115}
                  onError={(event) => {
                    if (event.currentTarget.getAttribute('src') !== '/crevora-logo.png') event.currentTarget.src = '/crevora-logo.png';
                  }}
                />
              </Link>
              <Button variant="nav" size="icon" aria-label="Close menu" autoFocus onClick={() => setOpen(false)}>
                <X />
              </Button>
            </div>
            <nav aria-label="Mobile navigation">
              {mobileNavItems.map((item, index) => (
                <a key={`${item.to}-${item.title}`} href={item.to} onClick={() => setOpen(false)}>
                  <span className="menu-index">0{index + 1}</span>
                  {item.title}
                  <ArrowUpRight />
                </a>
              ))}
            </nav>
            <nav className="menu-services" aria-label="Service pages">
              {serviceMenu.map((entry) => (
                <Link key={entry.to} to={entry.to} onClick={() => setOpen(false)}>
                  {entry.title}
                  <ArrowUpRight size={16} />
                </Link>
              ))}
            </nav>
            <div className="menu-bottom">
              <span>
                {cmsGlobals.navbar['menuDescription'] || 'Social-first creative agency.'}
                <br />
                {settings['address'] || 'Windhoek, Namibia'}
              </span>
              <a href={whatsappLink} target="_blank" rel="noreferrer">
                <MessageCircle size={18} /> {cmsGlobals.navbar['whatsappLabel'] || 'Say hello on WhatsApp'}
              </a>
            </div>
          </div>
        )}
        {settings['bannerText'] && (
          <aside className="site-announcement">
            {(settings['bannerVideo'] || settings['bannerImage']) && <SiteMedia alt="" loading="lazy" src={settings['bannerImage']} video={settings['bannerVideo']} />}
            <span>{settings['bannerText']}</span>
          </aside>
        )}
        <div className="scroll-progress" aria-hidden="true" />
        <main id="main-content" key={location.pathname} className="page-enter">
          <CmsPageContent pageId={pageId}>
            {children}
            <CmsPageSections pageId={pageId} />
          </CmsPageContent>
        </main>
        <a className="whatsapp-fab" href={whatsappLink} target="_blank" rel="noreferrer" aria-label="Chat with CREVORA on WhatsApp">
          <MessageCircle size={20} />
          <span>WhatsApp</span>
        </a>
        <footer className="studio-footer">
          <div className="footer-top">
            <span className="eyebrow">
              <span className="status-dot" /> {cmsGlobals.footer['availability'] || settings['availability'] || 'Taking on new projects'}
            </span>
            <span className="footer-location">
              {(cmsGlobals.footer['description'] || 'Partnering with Namibian businesses through strategic digital marketing, branding, and creative solutions.\nServing businesses across Namibia and international markets.').split('\n').map((line, index) => (
                <span key={`${line}-${index}`}>
                  {index > 0 && <br />}
                  {line}
                </span>
              ))}
            </span>
          </div>
          <div className="footer-call reveal">
            <h2>
              {cmsGlobals.footer['callout'] ? (
                cmsGlobals.footer['callout'].split('\n').map((line, index) => (
                  <span key={`${line}-${index}`}>
                    {index > 0 && <br />}
                    {line}
                  </span>
                ))
              ) : (
                <>
                  Let’s make
                  <br />
                  <span>something matter.</span>
                </>
              )}
            </h2>
            <Button variant="round" asChild>
              <Link to="/contact" aria-label={cmsGlobals.footer['contactButtonLabel'] || 'Start a conversation'}>
                <ArrowUpRight />
              </Link>
            </Button>
          </div>
          <div className="footer-middle">
            <a className="footer-email" href={`mailto:${cmsGlobals.footer['email'] || settings['email'] || 'hello@crevora.co'}`}>
              {cmsGlobals.footer['email'] || settings['email'] || 'hello@crevora.co'} <ArrowUpRight size={24} />
            </a>
            <a className="footer-whatsapp" href={whatsappLink} target="_blank" rel="noreferrer">
              <MessageCircle size={18} /> {cmsGlobals.footer['phone'] || settings['phone'] || '+264 81 578 1719'}
            </a>
            <span className="footer-whatsapp">{cmsGlobals.footer['hours'] || settings['hours'] || 'Mon – Fri: 08:00 – 19:00'}</span>
          </div>
          <div className="footer-nav">
            <div>
              {footerLinks.map((item) => (
                <a key={`${item.to}-${item.title}`} href={item.to}>
                  {item.title}
                </a>
              ))}
              <a href={whatsappLink} target="_blank" rel="noreferrer">
                {cmsGlobals.footer['whatsappLabel'] || 'WhatsApp'}
              </a>
            </div>
            <ul className="footer-socials" aria-label="CREVORA on social media">
              {renderedSocialLinks.map((x) => (
                <li key={x.name}>
                  <a href={x.url} target="_blank" rel="noreferrer" aria-label={`CREVORA on ${x.name}`}>
                    <SocialIcon name={x.name} />
                  </a>
                </li>
              ))}
            </ul>
            <span>{cmsGlobals.footer['studioLine'] || `Independent studio. Intentional work. ${settings['address'] || 'Windhoek, Namibia'}.`}</span>
          </div>
          <div className="footer-bottom">
            <span>
              © {new Date().getFullYear()} {cmsGlobals.footer['copyright'] || 'CREVORA. All rights reserved.'}
            </span>
            <nav className="footer-legal" aria-label="Legal">
              {legalFooterLinks.map((l) => (
                <a key={`${l.to}-${l.title}`} href={l.to}>
                  {l.title}
                </a>
              ))}
            </nav>
            <Button variant="nav" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
              {cmsGlobals.footer['backToTopLabel'] || 'Back to top'} <ArrowUpRight size={14} />
            </Button>
          </div>
        </footer>
      </div>
    </StudioGlobalsContext.Provider>
  );
}
