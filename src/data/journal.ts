import type { JournalArticle, JournalCategory } from "@/types";

export const JOURNAL_HEADER = {
  eyebrow: "Journal & Knowledge Hub",
  headline: "Essays on Adaptive Craft, Dignity & Inclusive Design.",
  description:
    "Original editorial perspectives from BEIBAC exploring why conventional fashion excludes millions, how adaptive engineering restores autonomy, and the beauty of handmade Indian textiles.",
} as const;

export const JOURNAL_CATEGORIES: JournalCategory[] = [
  "Adaptive Fashion",
  "Inclusive Design",
  "Accessibility",
  "Behind the Scenes",
  "BEIBAC Updates",
  "Community Stories",
  "Innovation",
  "Handmade Craftsmanship",
];

export const JOURNAL_ARTICLES: JournalArticle[] = [
  {
    id: "art-why-conventional-clothing-excludes",
    slug: "why-conventional-clothing-was-never-built-for-everyone",
    title: "Why Conventional Clothing Was Never Built for Everyone",
    description:
      "Examining the quiet daily barriers hidden inside standard buttons, narrow openings, and standing-only patterns — and how adaptive fashion reframes dignity.",
    excerpt:
      "A tiny shirt button, a rigid waistband, or an abrasive interior seam rarely gets noticed until it turns a five-minute morning ritual into a daily obstacle. Adaptive fashion begins by questioning those defaults.",
    category: "Adaptive Fashion",
    status: "published",
    visibility: "public",
    createdAt: "2026-02-10T00:00:00.000Z",
    updatedAt: "2026-04-01T00:00:00.000Z",
    publishedAt: "2026-02-10T00:00:00.000Z",
    featured: true,
    readingTimeMinutes: 5,
    authorLabel: "BEIBAC Editorial Desk",
    editorialLabel: "Original Editorial Essay",
    coverImage: {
      src: "/images/hero-editorial.jpg",
      alt: "Editorial preview of an Indian woman seated in a minimalist charcoal wheelchair wearing a deep burgundy handloom jacket and ivory linen trousers.",
      caption: "Dignified adaptive silhouette study — Editorial Preview",
      isEditorialPreview: true,
    },
    sections: [
      {
        id: "the-invisible-default",
        heading: "The Invisible Default in Mainstream Tailoring",
        paragraphs: [
          "For over a century, mass-produced clothing has been drafted around a single imagined wearer: standing upright, symmetrical, with full bilateral hand dexterity and no sensory sensitivities. Every pattern block, seam placement, and closure scale quietly reinforces that assumption.",
          "When a garment fails to fit a body that moves, sits, or dresses differently, society has historically asked the person to adapt — through awkward alterations, oversized garments, or clinical-looking alternatives that strip away personal style.",
        ],
      },
      {
        id: "dignity-in-everyday-rituals",
        heading: "Dignity Lives in the Quiet Ritual of Dressing",
        paragraphs: [
          "Choosing what to wear is one of the first acts of self-expression each morning. When clothing requires assistance solely because of a rigid zipper or inaccessible fastening, it diminishes autonomy in a deeply personal moment.",
          "Adaptive fashion flips the premise: clothing should adapt to the human body, never the other way around. By rethinking closures, seam ergonomics, and seated geometry, fashion becomes a tool of independence rather than friction.",
        ],
      },
      {
        id: "india-adaptive-moment",
        heading: "Reimagining Inclusive Fashion in India",
        paragraphs: [
          "India possesses one of the world's richest textile and tailoring ecosystems — from breathable handloom cottons to generations of skilled patternmakers. Bringing that craft heritage into dialogue with universal accessibility is at the heart of BEIBAC's founding in New Delhi.",
        ],
      },
    ],
    tags: ["Adaptive Fashion", "Inclusive Design", "India", "Dignity"],
    relatedSlugs: [
      "anatomy-of-freedom-flex-denim",
      "handmade-craftsmanship-meets-accessibility",
    ],
  },
  {
    id: "art-anatomy-of-freedom-flex-denim",
    slug: "anatomy-of-freedom-flex-denim",
    title: "The Design Thinking Behind Freedom Flex Denim",
    description:
      "How dual-side access zippers, assistive pull loops, and a flexible waistband reimagine everyday denim without losing its timeless character.",
    excerpt:
      "Denim is perhaps the most universal symbol of effortless everyday style — yet traditional rigid jeans are among the hardest garments to wear comfortably when seated or dressing with limited mobility.",
    category: "Innovation",
    status: "published",
    visibility: "public",
    createdAt: "2026-02-22T00:00:00.000Z",
    updatedAt: "2026-04-01T00:00:00.000Z",
    publishedAt: "2026-02-22T00:00:00.000Z",
    featured: false,
    readingTimeMinutes: 4,
    authorLabel: "BEIBAC Design Studio",
    editorialLabel: "Product Design Note",
    coverImage: {
      src: "/images/collection-denim.jpg",
      alt: "Editorial preview of Freedom Flex Denim in deep indigo with champagne-gold side-seam adaptive zipper pulls.",
      caption: "Freedom Flex Denim — Editorial Preview",
      isEditorialPreview: true,
    },
    sections: [
      {
        id: "rethinking-a-wardrobe-icon",
        heading: "Rethinking a Wardrobe Icon",
        paragraphs: [
          "Conventional jeans rely on stiff weaves, low back rises that gap when seated, and tight ankle openings that make dressing exhausting. Many people with mobility differences simply give up on denim altogether.",
          "With Freedom Flex Denim, BEIBAC set out to honour the timeless poise of classic indigo denim while rebuilding how the garment opens, flexes, and moves.",
        ],
      },
      {
        id: "three-functional-pillars",
        heading: "Dual-Side Zippers, Assistive Pull Loops & Flexible Waistband",
        paragraphs: [
          "Freedom Flex Denim integrates three verified adaptive features: dual-side access zippers that simplify dressing and seated adjustment, assistive pull loops designed for easier grip and independent pulling, and a flexible waistband engineered to remain comfortable throughout the day.",
          "Each detail is proportioned with editorial restraint so the wearer's personal style — not the adaptive mechanism — leads the visual impression.",
        ],
      },
    ],
    tags: ["Freedom Flex Denim", "Adaptive Denim", "Innovation", "Design"],
    relatedSlugs: [
      "why-conventional-clothing-was-never-built-for-everyone",
      "designing-for-sensory-and-tactile-comfort",
    ],
  },
  {
    id: "art-handmade-craftsmanship-accessibility",
    slug: "handmade-craftsmanship-meets-accessibility",
    title: "Where Handmade Craftsmanship Meets Accessibility",
    description:
      "Why Indian artisanal needlework, natural weaves, and unhurried tailoring are natural allies of truly inclusive fashion.",
    excerpt:
      "Fast fashion optimizes for speed and uniformity. Handmade craftsmanship optimizes for the human hand — which makes artisanal Indian craft uniquely suited to adaptive apparel.",
    category: "Handmade Craftsmanship",
    status: "published",
    visibility: "public",
    createdAt: "2026-03-05T00:00:00.000Z",
    updatedAt: "2026-04-01T00:00:00.000Z",
    publishedAt: "2026-03-05T00:00:00.000Z",
    featured: false,
    readingTimeMinutes: 4,
    authorLabel: "BEIBAC Editorial Desk",
    editorialLabel: "Craft Perspective",
    coverImage: {
      src: "/images/philosophy-atelier.jpg",
      alt: "Editorial preview of an Indian artisan's hands stitching champagne-gold thread onto deep burgundy handwoven cotton beside concealed magnetic snaps.",
      caption: "Atelier hand-finishing study — Editorial Preview",
      isEditorialPreview: true,
    },
    sections: [
      {
        id: "the-empathy-of-craft",
        heading: "The Empathy Built Into Handwork",
        paragraphs: [
          "Every hand-finished seam carries intention. In adaptive clothing, where an exposed interior ridge can cause pressure discomfort for a seated wearer, careful hand-finishing and flat-felled seam construction are not ornamental luxuries — they are functional acts of care.",
        ],
      },
      {
        id: "tactile-beauty",
        heading: "Tactile Beauty Without Compromise",
        paragraphs: [
          "From breathable Indian handloom cottons to ergonomic ring-pull clasps on handmade accessories, craftsmanship allows accessibility to feel warm, dignified, and deeply human.",
        ],
      },
    ],
    tags: ["Handmade Craftsmanship", "Indian Textiles", "Adaptive Fashion"],
    relatedSlugs: [
      "why-conventional-clothing-was-never-built-for-everyone",
      "designing-for-sensory-and-tactile-comfort",
    ],
  },
  {
    id: "art-sensory-and-tactile-comfort",
    slug: "designing-for-sensory-and-tactile-comfort",
    title: "Designing for Sensory & Tactile Comfort in Everyday Wear",
    description:
      "Understanding how breathable natural fibres, tagless interiors, and thoughtful seam placement create calmer, more welcoming clothing for diverse sensory needs.",
    excerpt:
      "Accessibility is not only about mobility — it is also about how fabric speaks to the skin over eight or twelve hours of daily life.",
    category: "Accessibility",
    status: "published",
    visibility: "public",
    createdAt: "2026-03-18T00:00:00.000Z",
    updatedAt: "2026-04-01T00:00:00.000Z",
    publishedAt: "2026-03-18T00:00:00.000Z",
    featured: false,
    readingTimeMinutes: 3,
    authorLabel: "BEIBAC Editorial Desk",
    editorialLabel: "Accessibility Guide",
    coverImage: {
      src: "/images/moment-textile.jpg",
      alt: "Editorial preview of flowing deep burgundy and warm ivory handloom cotton-silk textiles catching golden sunlight.",
      caption: "Natural weave texture study — Editorial Preview",
      isEditorialPreview: true,
    },
    sections: [
      {
        id: "beyond-visible-access",
        heading: "Beyond Visible Accessibility",
        paragraphs: [
          "Scratchy neck labels, stiff synthetic linings, and bulky side seams can cause real distress for neurodivergent wearers, individuals with sensory sensitivities, and people recovering from medical procedures.",
          "Thoughtful universal design addresses these details quietly: soft natural weaves, tagless necklines, and smooth interior finishing benefit every wearer without announcing themselves.",
        ],
      },
      {
        id: "comfort-as-confidence",
        heading: "Comfort as the Foundation of Confidence",
        paragraphs: [
          "When your clothing stops distracting you with friction, heat, or tightness, your energy returns to your work, your conversations, and your presence. That is why Comfort and Confidence stand side by side in BEIBAC's four brand principles.",
        ],
      },
    ],
    tags: ["Accessibility", "Sensory Comfort", "Inclusive Design", "Natural Fibres"],
    relatedSlugs: [
      "why-conventional-clothing-was-never-built-for-everyone",
      "handmade-craftsmanship-meets-accessibility",
    ],
  },
];
