import type {
  CollaborationPartnerType,
  FaqItem,
  NavItem,
  SocialLink,
} from "@/types";

export const BRAND_INFO = {
  name: "BEIBAC",
  fullName: "Brand Embraces Inner Beauty & Confidence",
  establishedYear: 2025,
  city: "New Delhi",
  country: "India",
  locationLabel: "New Delhi, India",
  heroHeadline: "Fashion That Adapts To You.",
  heroSupporting:
    "Designed for independence. Crafted with empathy. Made for everyone.",
  heroPrimaryCta: "Explore Collections",
  heroSecondaryCta: "Discover Our Story",
  collaborationHeadline: "Let's Make Fashion More Inclusive, Together.",
  collaborationSubcopy:
    "We welcome conversations with NGOs, hospitals and rehabilitation centres, corporate CSR teams, educational institutions, fashion designers, volunteers, retail partners, and media organisations committed to dignified, accessible fashion.",
} as const;

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Our Story", href: "/about" },
  { label: "Collections", href: "/collections" },
  { label: "Our Journey", href: "/journey" },
  { label: "Events", href: "/events" },
  { label: "Gallery", href: "/gallery" },
  { label: "Impact", href: "/impact" },
  { label: "Journal", href: "/journal" },
  { label: "Contact", href: "/contact" },
];

export const FOOTER_SECONDARY_LINKS: NavItem[] = [
  { label: "Collaborations", href: "/collaborations" },
  { label: "Accessibility Statement", href: "/accessibility" },
  { label: "Privacy Information", href: "/privacy" },
];

export const VERIFIED_SOCIAL_LINKS: SocialLink[] = [
  {
    name: "Instagram",
    handle: "@beibac.in",
    url: "https://www.instagram.com/beibac.in/",
    ariaLabel: "Visit BEIBAC official Instagram profile (@beibac.in)",
  },
  {
    name: "LinkedIn",
    handle: "BEIBAC",
    url: "https://www.linkedin.com/company/beibac/",
    ariaLabel: "Visit BEIBAC official LinkedIn company page",
  },
];

export const COLLABORATION_PARTNER_TYPES: CollaborationPartnerType[] = [
  {
    id: "ngos",
    title: "NGOs & Disability Collectives",
    shortTitle: "NGOs",
    description:
      "Co-design workshops, community fitting dialogues, and accessibility advocacy rooted in lived experience.",
    collaborationScope: "Community co-design, advocacy showcases, and outreach",
  },
  {
    id: "hospitals-rehab",
    title: "Hospitals & Rehabilitation Centres",
    shortTitle: "Hospitals & Rehab",
    description:
      "Ergonomic garment consultations supporting patients, mobility-aid users, and post-operative comfort with dignity.",
    collaborationScope: "Adaptive comfort research and clinical-adjacent dressing ease",
  },
  {
    id: "corporate-csr",
    title: "Corporate CSR & Inclusion Teams",
    shortTitle: "Corporate CSR",
    description:
      "Inclusive fashion initiatives, workplace accessibility dialogues, and sponsored community showcases across India.",
    collaborationScope: "Inclusion summits, CSR dialogues, and employee awareness",
  },
  {
    id: "educational-institutions",
    title: "Educational Institutions",
    shortTitle: "Institutions",
    description:
      "Campus dialogues, adaptive design workshops, and student engagement bridging empathy with textile craft.",
    collaborationScope: "Talks, workshops, and academic design collaborations",
  },
  {
    id: "fashion-designers",
    title: "Fashion Designers & Craft Artisans",
    shortTitle: "Designers & Artisans",
    description:
      "Pattern engineering, tactile closures, and Indian handloom craftsmanship reimagined for universal ease.",
    collaborationScope: "Capsule co-creation, tailoring craft, and textile innovation",
  },
  {
    id: "volunteers",
    title: "Individual Volunteers & Advocates",
    shortTitle: "Volunteers",
    description:
      "Individuals with lived experience, stylists, storytellers, and allies helping build India's inclusive fashion community.",
    collaborationScope: "Fitting feedback, event support, and community advocacy",
  },
  {
    id: "retail-partners",
    title: "Retail & Exhibition Partners",
    shortTitle: "Retail Partners",
    description:
      "Curated pop-ups, inclusive retail spaces, and gallery exhibitions bringing adaptive silhouettes to wider audiences.",
    collaborationScope: "Pop-up showcases, curated racks, and accessible fitting spaces",
  },
  {
    id: "media-organisations",
    title: "Media & Editorial Organisations",
    shortTitle: "Media",
    description:
      "Features, documentary storytelling, and dignified coverage expanding national awareness of adaptive fashion in India.",
    collaborationScope: "Press features, visual stories, and inclusion panels",
  },
];

export const CONTACT_FAQS: FaqItem[] = [
  {
    id: "faq-what-is-beibac",
    question: "What does BEIBAC stand for?",
    answer:
      "BEIBAC stands for Brand Embraces Inner Beauty & Confidence. Established in 2025 in New Delhi, BEIBAC is an Indian adaptive clothing and inclusive fashion brand centred on accessibility, independence, dignity, and handmade craftsmanship.",
  },
  {
    id: "faq-purchase",
    question: "Can I purchase BEIBAC garments online right now?",
    answer:
      "Direct online checkout is not active yet. We are currently showcasing our adaptive design pillars — including our Freedom Flex Denim showcase — while building our full digital catalogue. You may submit a product enquiry or reach out via Instagram (@beibac.in) or LinkedIn.",
  },
  {
    id: "faq-freedom-flex",
    question: "What makes Freedom Flex Denim adaptive?",
    answer:
      "Freedom Flex Denim highlights verified adaptive features including dual-side access zippers, assistive pull loops, and a flexible waistband — thoughtfully tailored to support easier dressing and seated comfort without compromising classic denim aesthetics.",
  },
  {
    id: "faq-collaborate",
    question: "How can my organisation, institution, or NGO collaborate with BEIBAC?",
    answer:
      "Visit our Collaborations page to review our eight partnership pathways and prepare a structured collaboration proposal, or message our New Delhi team directly on LinkedIn or Instagram.",
  },
  {
    id: "faq-accessibility",
    question: "How does this website support accessibility?",
    answer:
      "The BEIBAC platform is designed toward WCAG 2.2 AA standards with keyboard navigation, visible focus indicators, High Contrast Mode, adjustable text sizes (100%, 112%, 125%), and Reduced Motion controls accessible from the header, footer, and floating accessibility control.",
  },
];
