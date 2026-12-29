import type { JourneyCategory, JourneyMilestone } from "@/types";

export const JOURNEY_HEADER = {
  eyebrow: "Our Journey",
  headline: "Every Milestone, Stitched With Purpose.",
  description:
    "From our founding in New Delhi in 2025 to national dialogues on inclusion, education, and adaptive design — explore BEIBAC's verified historical archive.",
} as const;

export const JOURNEY_CATEGORIES: JourneyCategory[] = [
  "Exhibitions",
  "Product Development",
  "Collaborations",
  "Awareness Campaigns",
  "Workshops",
  "Media Coverage",
  "Achievements",
  "Community Initiatives",
];

export const JOURNEY_MILESTONES: JourneyMilestone[] = [
  {
    id: "establishment-2025",
    slug: "establishment-of-beibac-2025",
    year: "2025",
    period: "Foundation",
    title: "Establishment of BEIBAC",
    description:
      "BEIBAC — Brand Embraces Inner Beauty & Confidence — was founded in New Delhi in 2025 to champion adaptive clothing, inclusive fashion, and handmade craftsmanship in India.",
    location: "New Delhi, India",
    category: "Achievements",
    status: "published",
    visibility: "public",
    createdAt: "2025-01-01T00:00:00.000Z",
    updatedAt: "2026-04-01T00:00:00.000Z",
    publishedAt: "2025-01-01T00:00:00.000Z",
    featured: true,
    summary:
      "BEIBAC — Brand Embraces Inner Beauty & Confidence — is founded in New Delhi with a singular purpose: to craft dignified, accessible, and handmade adaptive fashion in India.",
    significance:
      "Laid the design principles of Inclusivity, Independence, Comfort, and Confidence.",
    details: [
      "Established BEIBAC's founding mission in New Delhi around accessibility, dignity, and human-centred apparel design.",
      "Defined four core brand pillars: Inclusivity, Independence, Comfort, and Confidence.",
      "Began research and dialogue with community members on everyday dressing barriers in conventional Indian fashion.",
    ],
    coverImage: {
      src: "/images/philosophy-atelier.jpg",
      alt: "Editorial preview representing BEIBAC's New Delhi founding craftsmanship ethos: deep burgundy handwoven cotton, champagne-gold thread, and concealed magnetic closures.",
      caption: "Founding craft ethos — Editorial Preview",
      isEditorialPreview: true,
    },
    tags: ["Founding", "New Delhi", "2025", "Adaptive Fashion"],
    socialLinks: [
      { label: "Instagram @beibac.in", url: "https://www.instagram.com/beibac.in/" },
      { label: "LinkedIn BEIBAC", url: "https://www.linkedin.com/company/beibac/" },
    ],
  },
  {
    id: "udaan-2025",
    slug: "udaan-national-navodaya-alumni-meet-2025",
    year: "2025",
    period: "Community Showcase",
    title: "UDAAN National Navodaya Alumni Meet 2025",
    description:
      "Presented BEIBAC's inclusive and adaptive fashion vision at the UDAAN National Navodaya Alumni Meet 2025.",
    location: "National Gathering, India",
    category: "Community Initiatives",
    status: "published",
    visibility: "public",
    createdAt: "2025-06-01T00:00:00.000Z",
    updatedAt: "2026-04-01T00:00:00.000Z",
    publishedAt: "2025-06-01T00:00:00.000Z",
    featured: true,
    summary:
      "Presented BEIBAC's vision of inclusive and adaptive clothing at the UDAAN National Navodaya Alumni Meet 2025, engaging educators, alumni, and changemakers in conversations around accessible design.",
    significance:
      "Connected adaptive fashion with a nationwide alumni community committed to social progress.",
    details: [
      "Shared BEIBAC's mission of dignified adaptive apparel with alumni leaders, educators, and social entrepreneurs.",
      "Gathered direct community feedback on everyday clothing accessibility across regions of India.",
      "Built awareness for inclusive fashion as an essential dimension of everyday independence.",
    ],
    coverImage: {
      src: "/images/moment-exhibition.jpg",
      alt: "Editorial preview illustrating a calm exhibition showcase atmosphere with adaptive garments on minimalist linen dress forms.",
      caption: "Showcase atmosphere — Editorial Preview (archival photography pending upload)",
      isEditorialPreview: true,
    },
    tags: ["UDAAN 2025", "Navodaya Alumni", "Community", "Awareness"],
    socialLinks: [
      { label: "Follow Updates on Instagram", url: "https://www.instagram.com/beibac.in/" },
    ],
  },
  {
    id: "thrive-inclusion-summit-2025",
    slug: "thrive-inclusion-summit-2025",
    year: "2025",
    period: "Inclusion Dialogue",
    title: "Thrive Inclusion Summit 2025",
    description:
      "Participated in the Thrive Inclusion Summit 2025, spotlighting adaptive apparel's role in independence and equitable representation.",
    location: "India",
    category: "Exhibitions",
    status: "published",
    visibility: "public",
    createdAt: "2025-10-01T00:00:00.000Z",
    updatedAt: "2026-04-01T00:00:00.000Z",
    publishedAt: "2025-10-01T00:00:00.000Z",
    featured: true,
    summary:
      "Participated in the Thrive Inclusion Summit 2025, spotlighting the role of adaptive apparel in everyday independence, workplace confidence, and equitable representation.",
    significance:
      "Amplified disability-inclusive fashion within broader national accessibility conversations.",
    details: [
      "Represented adaptive clothing within a dedicated inclusion summit ecosystem.",
      "Discussed how accessible garments directly support workplace readiness and self-expression.",
      "Connected with inclusion advocates, institutions, and accessibility allies.",
    ],
    coverImage: {
      src: "/images/collection-everyday.jpg",
      alt: "Editorial preview celebrating inclusive representation and contemporary adaptive silhouettes.",
      caption: "Inclusion dialogue — Editorial Preview (event photography pending upload)",
      isEditorialPreview: true,
    },
    tags: ["Thrive Inclusion Summit", "2025", "Inclusion", "Exhibition"],
    socialLinks: [
      { label: "BEIBAC on LinkedIn", url: "https://www.linkedin.com/company/beibac/" },
    ],
  },
  {
    id: "shiksha-samvad-2026",
    slug: "shiksha-samvad-2026",
    year: "2026",
    period: "Dialogue & Outreach",
    title: "Shiksha Samvad 2026",
    description:
      "Engaged at Shiksha Samvad 2026, bridging inclusive design thinking with educational dialogues and empathy-led craftsmanship.",
    location: "India",
    category: "Awareness Campaigns",
    status: "published",
    visibility: "public",
    createdAt: "2026-02-01T00:00:00.000Z",
    updatedAt: "2026-04-01T00:00:00.000Z",
    publishedAt: "2026-02-01T00:00:00.000Z",
    featured: true,
    summary:
      "Engaged at Shiksha Samvad 2026, bridging inclusive design thinking with educational dialogues and raising awareness on empathy-led craftsmanship among institutions and learners.",
    significance:
      "Expanded BEIBAC's outreach into educational ecosystems and future-ready inclusion.",
    details: [
      "Brought inclusive fashion and adaptive design thinking into educational conversations at Shiksha Samvad 2026.",
      "Highlighted empathy-driven design as a practical skill for students, educators, and young creators.",
      "Strengthened BEIBAC's commitment to long-term awareness alongside garment craft.",
    ],
    coverImage: {
      src: "/images/moment-textile.jpg",
      alt: "Editorial preview of flowing handloom cotton-silk textiles with champagne-gold embroidery.",
      caption: "Craft & awareness — Editorial Preview (event photography pending upload)",
      isEditorialPreview: true,
    },
    tags: ["Shiksha Samvad 2026", "Education", "Awareness", "Inclusion"],
    socialLinks: [
      { label: "BEIBAC on Instagram", url: "https://www.instagram.com/beibac.in/" },
    ],
  },
  {
    id: "freedom-flex-denim-showcase",
    slug: "freedom-flex-denim-showcase",
    year: "2026",
    period: "Design Milestone",
    title: "Freedom Flex Denim Showcase",
    description:
      "Unveiled BEIBAC's signature Freedom Flex Denim showcase highlighting dual-side access zippers, assistive pull loops, and a flexible waistband.",
    location: "BEIBAC Studio, New Delhi",
    category: "Product Development",
    status: "published",
    visibility: "public",
    createdAt: "2026-03-01T00:00:00.000Z",
    updatedAt: "2026-04-01T00:00:00.000Z",
    publishedAt: "2026-03-01T00:00:00.000Z",
    featured: true,
    summary:
      "Unveiled the Freedom Flex Denim showcase — demonstrating how an everyday wardrobe staple can be thoughtfully re-engineered with dual-side access zippers, assistive pull loops, and a flexible waistband.",
    significance:
      "Marked a defining expression of BEIBAC's balance between adaptive utility and timeless fashion.",
    details: [
      "Engineered dual-side access zippers for smoother dressing and seated ease.",
      "Integrated assistive pull loops to support independent grip and dressing autonomy.",
      "Crafted a flexible waistband tailored for sustained comfort without sacrificing classic denim lines.",
    ],
    coverImage: {
      src: "/images/collection-denim.jpg",
      alt: "Editorial lookbook preview of Freedom Flex Denim in deep indigo with champagne-gold side-seam adaptive zippers.",
      caption: "Freedom Flex Denim — Editorial Preview",
      isEditorialPreview: true,
    },
    tags: [
      "Freedom Flex Denim",
      "Product Development",
      "Dual-Side Zippers",
      "Adaptive Denim",
    ],
    socialLinks: [
      { label: "Explore Freedom Flex Denim", url: "/collections/freedom-flex-denim" },
    ],
  },
];
