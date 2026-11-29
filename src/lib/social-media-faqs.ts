export const socialMediaFaqs = [
  {
    q: "Why does Crevora focus on video content with a human face?",
    a: "We believe video is the most powerful content format because it combines visuals, sound, and message in one medium. But what truly makes it work is the human element.\n\nPeople buy from people. In the Namibian market especially, showing a real face is one of the fastest ways to build digital authority and genuine trust.\n\nIt doesn’t always have to be the business owner. A team member or brand ambassador can represent the brand just as effectively. Over time, we help shape a strong and consistent brand persona. A clear message delivered by a real person will always carry more weight than polished but faceless content.",
  },
  {
    q: "What happens on a shooting day?",
    a: "We keep shooting days simple, efficient, and relaxed. Our team brings all the necessary equipment to capture high-quality video and audio, so you can focus on being natural and comfortable on camera.\n\nWe handle the creative process end to end. From ideas and concepts to guided scripts, everything is prepared in advance. We also make sure your tone, delivery, and energy align with the brand persona we are building, so nothing feels forced or out of character.\n\nAll you need to prepare is the location. We currently cover Windhoek, Walvis Bay, and Swakopmund. For other locations in Namibia, travel arrangements can be discussed.",
  },
  {
    q: "How do we plan your content?",
    a: "We don’t post content just to stay active. Every month, we create a strategic content calendar aligned with your brand goals and direction.\n\nYou’ll receive the full calendar at the beginning of each month so you know exactly what will be published and when. To keep production and posting on schedule, we ask for feedback or approval within 48 hours.",
  },
  {
    q: "Who owns the content we create?",
    a: "All content created for your brand belongs fully to you.\n\nWe may feature selected work in our portfolio to showcase results and highlight successful collaborations, but ownership of the assets always remains with your business.",
  },
  {
    q: "How do payments work?",
    a: "To begin, we require a 70% deposit to initiate strategy and production. For ongoing monthly services, invoices are issued on an agreed date each month. Please note that all prices are exclusive of VAT.",
  },
  {
    q: "What happens after we move forward?",
    a: "Once we agree to proceed, we’ll walk you through everything in detail. You’ll receive a complete set of documents, including a Scope of Work, Service Agreement, and Terms of Payment.\n\nThis ensures expectations, timelines, and responsibilities are clearly defined before production begins. We believe transparency from the start allows you to focus on showing up for your brand, while we handle the strategy and execution behind the scenes.",
  },
] as const;

export const webSolutionsFaqs = [
  {
    q: "What types of businesses need a website, and what is its real function?",
    a: "Any business that wants to be taken seriously needs a website. This includes service-based businesses, professionals, growing brands, and companies that rely on trust before a customer makes a decision.\n\nA website functions as your digital headquarters. It explains your business clearly, builds credibility, answers key questions, and supports your sales or inquiry process. While social media creates attention, your website provides structure, clarity, and confidence for people who want to learn more before taking action.\n\nIn short, a website turns interest into trust, and trust into meaningful business conversations.",
  },
  {
    q: "Do you provide after-sales support?",
    a: "Yes. Every website project includes a post-launch priority support period to ensure everything runs smoothly after your site goes live.",
  },
  {
    q: "Who owns the website and its assets?",
    a: "You do. Once the project is completed, the website, design, and content belong fully to your business.\n\nWe may showcase selected work in our portfolio, but ownership always remains with you.",
  },
  {
    q: "Can I move my website to another hosting provider in the future?",
    a: "Yes. The websites we build are fully flexible and not locked into closed platforms. You are free to move your website, data, and files to another hosting provider at any time.\n\nWe do not build on restrictive systems that limit customization or ownership. This means your website is not tied to a single provider and can be customized, scaled, or migrated freely as your business grows.",
  },
  {
    q: "How do payments work?",
    a: "Projects typically require a deposit before work begins, with the remaining balance handled according to the agreed timeline.\n\nAll payment terms are clearly outlined in the Scope of Work and Service Agreement before the project starts.",
  },
  {
    q: "What is the next step if I’m interested?",
    a: "If you’re interested, the next step is a private discussion. We’ll understand your business goals, assess your needs, and recommend the right website structure for you.\n\nFrom there, we’ll provide a clear proposal and timeline before any work begins.",
  },
] as const;

export type SocialMediaFaq = { q: string; paragraphs: string[] };

export function serializeSocialMediaFaqs(faqs: readonly { q: string; a: string }[]) {
  return faqs.map(({ q, a }) => [q, ...a.split(/\n\s*\n/)].join("|")).join("\n");
}

export function parseSocialMediaFaqs(value: string): SocialMediaFaq[] {
  return value.split("\n").flatMap((line) => {
    const [q, ...paragraphs] = line.split("|").map((part) => part.trim());
    if (!q || paragraphs.length === 0 || paragraphs.some((paragraph) => !paragraph)) return [];
    return [{ q, paragraphs }];
  });
}
