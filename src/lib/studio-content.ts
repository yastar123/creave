import type { SiteContent } from "./site-content-shared";

import socialVisual from "@/assets/svc-social.webp";
import motionVisual from "@/assets/svc-motion.webp";
import webVisual from "@/assets/svc-web.webp";
import obsidianVisual from "@/assets/hero-obsidian.webp";

const mora = obsidianVisual;
const stride = webVisual;
const chrome = obsidianVisual;
const phone = socialVisual;
const poster = motionVisual;

export const gallery = [
  { title: 'Feed Studies', category: 'Short-form video', image: phone, alt: 'Smartphone showing a vertical fashion video beside a black sculpted stone' },
  { title: 'MORA', category: 'Brand identity', image: mora, alt: 'MORA concept identity with green tea packaging and printed cards' },
  { title: 'Asterisk', category: 'Poster system', image: poster, alt: 'Black identity poster with a large white asterisk on a concrete wall' },
  { title: 'STRIDE', category: 'Campaign direction', image: stride, alt: 'Silver running sneaker against a bright lime background' },
  { title: 'Form', category: 'Visual exploration', image: chrome, alt: 'Sculptural silver chrome ribbons' },
];

export const defaultSocialMediaPackages = [
  {
    name: 'Silver Foundation',
    price: 'N$ 9900',
    period: '/month',
    description: 'Perfect for startups establishing a professional digital presence.',
    ctaLabel: 'Request Private Discussion',
    features: [
      '7 Strategic Narrative Videos (IG Reels & TikTok)',
      '5 Premium Brand Visuals (IG Feed)',
      '2 Platform Mirroring (IG & TikTok)',
      'Strategic Content Planning & Monthly Calendar',
      'Trend, Ideas & Audience Research',
      'Persuasive Scripting & Storytelling',
      'Community Management (DM & Comments response within 48h)',
      'SEO Caption Copywriting & Hashtag Strategy',
      'Performance Monitoring & Insight Reporting',
      '2 Revision Sessions',
    ],
  },
  {
    name: 'Gold Growth',
    price: 'N$ 17900',
    period: '/month',
    description: 'Designed for ambitious brands ready to scale with a data-driven strategy.',
    ctaLabel: 'Request Private Discussion',
    features: [
      '12 Strategic Narrative Videos (IG Reels & TikTok)',
      '10 Premium Brand Visuals (IG Feed & Facebook)',
      '3 Platform (IG, TikTok, Facebook)',
      'Strategic Ad Management (N$ 1000 Ad Spend Included)',
      'Interactive Story Engagement Strategy (Polls, Q&A, CTA & Conversations)',
      'Audience Personas & Targeting Strategy',
      'Strategic Content Planning & Monthly Calendar',
      'Trend, Ideas & Audience Research',
      'Persuasive Scripting & Storytelling',
      'Community Management (DM & Comments response within 48h)',
      'SEO Caption Copywriting & Hashtag Strategy',
    ],
  },
  {
    name: 'Platinum Transformation',
    price: 'Ask for pricing',
    description: 'The ultimate solution for market leaders seeking total brand transformation.',
    ctaLabel: 'Request Private Discussion',
    features: [
      '18 Strategic Narrative Videos (IG Reels & TikTok)',
      '2 High-Value Strategic Carousels (Multi-slide Brand Storytelling)',
      '10 Premium Brand Visuals (IG Feed & Facebook)',
      'Full Brand Positioning Strategy (USP, Brand Promise, Competitive Positioning)',
      'Brand Messaging Framework',
      'Storytelling Roadmap',
      'Advanced Community Management',
      'Influencer & UGC Collaboration Strategy',
      'Full Campaign Planning (Seasonal Activations, Strategic Giveaways, & Promotional Tie-ins)',
      '4 Revision Sessions',
    ],
  },
];

export const services = [
  { title: 'Social Media Marketing & Branding', to: '/social-media-management-namibia', menuNote: 'Core focus — strategy, short-form video, management', short: 'Social Media Marketing\n& Branding', description: 'Our core focus. We build your brand on social media through strategy, organic short-form video for Instagram Reels and TikTok, content planning, management and reporting — so the right audience finds you and turns into real business.', tags: ['Strategy & positioning', 'Organic short-form video', 'Management & reporting'], detail: 'From brand positioning, content pillars and recurring series to production, community engagement and performance analysis, every creative decision is tied to your business goals.', price: 'Price on request', packages: defaultSocialMediaPackages },
  { title: 'Brand Identity & Visual', to: '/brand-identity-namibia', menuNote: 'Logo systems, guidelines, rebranding', short: 'Brand Identity\n& Visual', description: 'We build or refine the visual identity of your business — logo systems, colour, typography direction, graphic elements and brand guidelines.', tags: ['Logo systems', 'Brand guidelines', 'Rebranding'], detail: 'A coherent identity applied across your business communication, designed to work wherever your brand shows up.' },
  { title: 'Creative Content & Motion', to: '/creative-visuals-motion-namibia', menuNote: 'Campaign assets, video and motion', short: 'Creative Content\n& Motion', description: 'Social media designs, campaign assets, short-form video, editing and motion graphics that help your brand communicate with more impact.', tags: ['Campaign assets', 'Video editing', 'Motion graphics'], detail: 'We shape creative concepts, visuals and motion around your story, audience and project scope.' },
  { title: 'Web & Digital Solutions', to: '/web-solutions-namibia', menuNote: 'Business websites and landing pages', short: 'Web & Digital\nSolutions', description: 'Business websites, landing pages and responsive digital solutions that give your brand a clear, professional home online.', tags: ['Business websites', 'Landing pages', 'Responsive design'], detail: 'Clear structure, intentional design and mobile-first development within the scope of each project.' },
];
export const defaultWebsitePackages = [
  {
    name: 'Silver Website',
    price: 'N$ 12 900',
    period: 'one-time',
    description: 'A clean, professional website to build trust and help small businesses get online.',
    features: [
      'Complete Website Setup Up to 5 Pages (Home, About, Services, Contact, Portfolio/Projects)',
      'Mobile & Tablet Responsive',
      'Free Domain (.com, .net, .cc, .store) & secure hosting for 1 Year',
      'Basic SEO Setup & Google Search Integration',
      'Modern Design with Motion',
      'SSL Certificate for secure browsing',
      'WhatsApp Instant Chat, Email & Social Media Integration',
      'Fast Loading Speed',
      'Flexible, No-Lock-In Platforms',
      '1 Premium Strategic Hero Banner',
      'Easy Content Dashboard',
      '30-Day Post-Launch Priority Support',
      '2 Complimentary Content Refinements (within 30 days of launch)',
    ],
  },
  {
    name: 'Gold Growth',
    price: 'N$ 18 900',
    period: 'one-time',
    featured: true,
    badge: 'Most Popular',
    description: 'For businesses ready to scale and turn their website into a marketing engine.',
    features: [
      'Complete Website Setup Up to 7 Pages',
      'Professional Product/Service Catalog (Perfect for Car Dealers, Property Listings, or Portfolios)',
      'Free Domain (.com, .net, .cc, .store) & secure hosting for 1 Year',
      'Mobile & Tablet Responsive',
      'Custom Business Email Setup (Up to 5 @yourbrand.com)',
      'Automated ticketing system for professional customer service (If Required)',
      'Website Live Chat Integration (If Required)',
      'Real-Time Reporting Page',
      'Full Website Copywriting',
      'Advanced SEO Strategy & Google Search Integration',
      'Modern Design with Interactive Elements & Advanced Motion Experience',
      'SSL Certificate for secure browsing',
      'WhatsApp Instant Chat, Email & Social Media Integration',
      'Fast Loading Speed',
      'Flexible, No-Lock-In Platforms',
      '2 Premium Strategic Hero Banner',
      'Easy Content Dashboard',
      '60-Day Post-Launch Priority Support',
      '3 Complimentary Content Refinements (within 30 days of launch)',
    ],
  },
  {
    name: 'Bespoke Web Solutions',
    price: 'Price on request',
    period: '',
    description: 'Custom-built websites for businesses with complex needs and long-term growth goals.',
    features: [
      'Unlimited Pages & Sections',
      'Unlimited Professional Email Accounts',
      'Custom-Built Business Logic',
      'Complex System Integration',
      'Priority Security & Advanced Maintenance',
      'Backup & Recovery Setup',
      'Third-Party API & Software Connectivity',
      'Custom Admin Training & Documentation',
      'Future-Proof Scalable Architecture',
      'Custom Marketplace & Platform Solutions',
    ],
  },
];
export type Project = { slug: string; name: string; client: string; year: string; category: string; services: string[]; image: string; alt: string; title: string; description: string; challenge: string; approach: string; result: string; gallery: { image: string; alt: string }[] };
// Placeholder portfolio content (dummy) until real case studies are supplied.
export const projects: Project[] = [
  { slug: 'mora', name: 'MORA', client: 'MORA (concept)', year: '2026', category: 'Brand identity & visual', services: ['Brand Identity & Visual', 'Packaging'], image: mora, alt: 'MORA concept identity with green tea packaging, printed cards and iced matcha', title: 'A fresh perspective on everyday rituals.', description: 'A self-initiated botanical tea identity exploring a calm visual language, tactile packaging and a cohesive brand world. Concept work, not a commissioned client project.', challenge: 'Create a tea brand that feels calm and premium without looking like every other wellness label on the shelf.', approach: 'A restrained palette, a soft botanical mark and generous whitespace, applied consistently across packaging, cards and social.', result: 'A complete identity system ready to roll out across packaging, print and social media.', gallery: [{ image: mora, alt: 'MORA packaging and printed cards' }, { image: poster, alt: 'Poster study exploring the identity system' }] },
  { slug: 'stride', name: 'STRIDE', client: 'STRIDE (concept)', year: '2026', category: 'Creative content & direction', services: ['Creative Content & Motion', 'Social Media Marketing & Branding'], image: stride, alt: 'Silver running sneaker photographed against a bright lime background', title: 'Built to stand out. Made to move.', description: 'A self-initiated campaign direction exploring bold colour, considered product imagery and a strong visual point of view. Concept work, not a commissioned client project.', challenge: 'Make a product launch impossible to scroll past on Reels and TikTok.', approach: 'One bold colour, one hero product and a short-form video series built around a single hook.', result: 'A campaign toolkit of key visuals, vertical video concepts and feed layouts.', gallery: [{ image: stride, alt: 'STRIDE key visual' }, { image: phone, alt: 'Vertical video concept on a smartphone' }] },
  { slug: 'feed-studies', name: 'Feed Studies', client: 'Studio exploration', year: '2026', category: 'Social media & short-form video', services: ['Social Media Marketing & Branding'], image: phone, alt: 'Smartphone showing a vertical fashion video beside a black sculpted stone', title: 'Content built for how people actually watch.', description: 'An exploration of recurring short-form series, hooks and feed rhythm for a fashion brand. Concept work.', challenge: 'Turn a brand mood into a repeatable content format.', approach: 'Content pillars, a recurring series and a hook library adapted for each platform.', result: 'A 30-day short-form content plan with platform-specific edits.', gallery: [{ image: phone, alt: 'Vertical video on a phone' }, { image: chrome, alt: 'Chrome visual exploration' }] },
];

// Client logos shown in "Trusted By". Only add logos you have permission to use.
export const trustedBy: { name: string; logo?: string; url?: string }[] = [];

// Add only verified CREVORA social profiles here.
export const socials: { name: string; url: string }[] = [];

export type Article = { slug: string; category: string; title: string; excerpt: string; date: string; author: string; body: string[]; related: { label: string; to: string }; image?: string; video?: string; imageAlt?: string; status?: "draft" | "published" };
export const articles: Article[] = [
  { slug: 'beyond-the-like-strategy-digital-marketing-namibia', category: 'Strategic Insights', date: '2026-09-02', author: 'CREVORA Studio', title: 'Beyond the Like: Why Strategy is the Real Winner for Digital Marketing in Namibia in 2026', excerpt: 'Likes feel good, but they don\'t pay the bills. The brands winning in Namibia have a clear strategy behind every post.', body: ['Likes feel good, but they don\'t pay the bills. The brands winning in Namibia in 2026 are the ones with a clear strategy behind every post — knowing who they\'re talking to, what they want that audience to do, and how each piece of content moves the business forward.', 'Strategy starts with the audience. Who are they, where do they scroll, and what makes them stop? Once that is clear, content pillars and recurring series give your feed rhythm instead of randomness.', 'Finally, measure what matters: reach, watch time, saves, shares, profile visits and inquiries. Those numbers tell you what to make next.'], related: { label: 'Social Media Marketing & Branding', to: '/social-media-management-namibia' } },
  { slug: 'the-human-advantage-namibian-brand-needs-a-face', category: 'Strategic Insights', date: '2026-08-12', author: 'CREVORA Studio', title: 'The Human Advantage: Why Your Namibian Brand Needs a Face in 2026', excerpt: 'People trust people, not logos. Showing the real faces behind your business builds trust no graphic can.', body: ['People trust people, not logos. Showing the real faces behind your business — your team, your founder, your customers — builds the kind of trust that no polished graphic can.', 'Short-form video makes this easy: behind-the-scenes clips, founder stories and customer moments feel honest and travel far on Reels and TikTok.', 'In a feed full of noise, humanity is the differentiator.'], related: { label: 'Creative Content & Motion', to: '/creative-visuals-motion-namibia' } },
  { slug: 'the-irrelevance-trap-next-5-years', category: 'Branding', date: '2026-07-20', author: 'CREVORA Studio', title: 'The Irrelevance Trap: Is Your Business Ready for the Next 5 Years?', excerpt: 'Markets shift and audiences evolve. Relevant brands treat their identity as a living system.', body: ['Markets shift, platforms change, and audiences evolve. The businesses that stay relevant are the ones that treat their brand as a living system.', 'That means reviewing your identity, refining how it shows up, and realigning before the market forces you to.', 'A consistent visual identity and clear voice make every new channel easier to win.'], related: { label: 'Brand Identity & Visual', to: '/brand-identity-namibia' } },
  { slug: 'social-media-management-vs-just-posting', category: 'Digital Strategy', date: '2026-06-30', author: 'CREVORA Studio', title: 'Social Media Management vs. Just Posting: What Actually Drives Revenue in 2026?', excerpt: 'Posting is activity; management is strategy. Revenue comes from knowing your audience and measuring what converts.', body: ['Posting is activity; management is strategy.', 'Revenue comes from knowing your audience, planning content around business goals, and measuring what actually converts — not from filling a calendar with whatever\'s handy.', 'Good management includes profile optimisation, consistent scheduling, community engagement and monthly reporting with clear next steps.'], related: { label: 'Social Media Marketing & Branding', to: '/social-media-management-namibia' } },
  { slug: 'instagram-reels-vs-tiktok-namibian-businesses', category: 'Digital Strategy', date: '2026-06-10', author: 'CREVORA Studio', title: 'Reels or TikTok? Choosing the Right Short-Form Platform for Your Namibian Business', excerpt: 'Both platforms reward short video, but audiences and habits differ. Here is how to decide where to start.', body: ['Short-form video is now the fastest way for a local brand to be discovered. But Instagram Reels and TikTok are not the same room.', 'Start with your audience: where do your customers already spend time, and what do they expect to see there? A lodge, a dental practice and a streetwear label will each get a different answer.', 'Pick one platform to do well first, build a recurring content series, and only then adapt it for the second.'], related: { label: 'Social Media Marketing & Branding', to: '/social-media-management-namibia' } },
  { slug: 'brand-guidelines-small-business', category: 'Branding', date: '2026-05-22', author: 'CREVORA Studio', title: 'Do Small Businesses Really Need Brand Guidelines?', excerpt: 'A short, practical guideline keeps every post, flyer and signboard looking like the same business.', body: ['Brand guidelines sound like something only big corporations need. In reality, they matter most when a small team is producing content quickly.', 'A useful guideline can be a few pages: logo usage, colours, typography, tone of voice and a handful of examples.', 'The result is consistency — and consistency is what makes people remember you.'], related: { label: 'Brand Identity & Visual', to: '/brand-identity-namibia' } },
  { slug: 'landing-page-that-converts', category: 'Web & Digital', date: '2026-05-04', author: 'CREVORA Studio', title: 'What Makes a Landing Page Actually Bring In Enquiries', excerpt: 'Clear message, one goal, fast loading on mobile. The basics that most landing pages still miss.', body: ['Most visitors arrive on a phone, often on mobile data. If your page is slow or confusing, they leave.', 'A good landing page has one goal, a headline that says what you do, proof that you can do it, and a clear way to get in touch — ideally WhatsApp.', 'Everything else is optional.'], related: { label: 'Web & Digital Solutions', to: '/web-solutions-namibia' } },
  { slug: 'hooks-first-three-seconds', category: 'Content & Motion', date: '2026-04-15', author: 'CREVORA Studio', title: 'The First Three Seconds: Writing Hooks That Stop the Scroll', excerpt: 'Your video is judged before it really starts. A practical look at hooks that earn attention honestly.', body: ['On short-form platforms, the first seconds decide whether anyone sees the rest.', 'Strong hooks are specific: a question your customer actually asks, a surprising result, or a visual that breaks the pattern of the feed.', 'Avoid clickbait. A hook should promise something the video delivers.'], related: { label: 'Creative Content & Motion', to: '/creative-visuals-motion-namibia' } },
];
const articleImages = [phone, mora, poster, stride, chrome];
articles.forEach((a, i) => { a.status ??= "published"; a.image ??= articleImages[i % articleImages.length]!; a.imageAlt ??= gallery.find(g => g.image === a.image)?.alt ?? a.title; });
export const legalLinks = [{ title: 'Privacy Policy', to: '/privacy-policy' }, { title: 'Terms of Service', to: '/terms' }] as const;

export const defaultSiteContent: SiteContent = {
  services,
  projects,
  articles,
  gallery,
  trustedBy,
  socials,
  legalLinks: [...legalLinks],
};
