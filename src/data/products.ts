import type { ProductRecord } from "@/types";

export const PRODUCTS_DATA: ProductRecord[] = [
  {
    id: "prod-freedom-flex-denim",
    slug: "freedom-flex-denim",
    title: "Freedom Flex Denim",
    description:
      "BEIBAC's signature adaptive denim showcase featuring dual-side access zippers, assistive pull loops, and a flexible waistband designed for dignified everyday independence.",
    category: "Freedom Flex Denim",
    collectionSlug: "freedom-flex-denim",
    collectionTitle: "Freedom Flex Denim",
    status: "published",
    visibility: "public",
    createdAt: "2026-01-15T00:00:00.000Z",
    updatedAt: "2026-04-01T00:00:00.000Z",
    publishedAt: "2026-02-01T00:00:00.000Z",
    featured: true,
    verificationStatus: "showcase",
    verificationLabel: "Verified Brand Showcase",
    tagline: "Classic indigo tailoring re-engineered for effortless access and seated ease.",
    overview:
      "Freedom Flex Denim represents BEIBAC's flagship adaptive denim showcase. Rather than treating accessibility as a visual compromise, the silhouette preserves the timeless poise of deep-indigo tailored denim while thoughtfully integrating functional openings and tactile assistance points.",
    verifiedHighlights: [
      "Dual-side access zippers for simplified dressing and seated convenience",
      "Assistive pull loops engineered for easier grip and independent wear",
      "Flexible waistband crafted for all-day comfort across standing and seated postures",
    ],
    adaptiveFeatures: [
      "Dual-side access zippers",
      "Assistive pull loops",
      "Flexible waistband",
      "Seated-comfort tailoring",
    ],
    materialInfo:
      "Flexible stretch indigo denim selected for breathability, gentle recovery, and smooth interior seam comfort. Exact GSM and blend specifications will be published upon commercial release.",
    designInspiration:
      "Inspired by the universal desire to wear everyday denim with confidence — removing the friction of rigid waistbands and narrow openings without altering denim's iconic character.",
    careInstructions: [
      "Fasten dual-side zippers fully before washing to protect hardware alignment.",
      "Machine wash cold on a gentle cycle with like dark colours.",
      "Line dry in shade; warm iron inside out if required.",
    ],
    sizeGuideNote:
      "Inclusive standing and seated fit guidance is currently being documented alongside community fitting sessions in New Delhi. Contact us for showcase measurement notes.",
    pricingNote: "Showcase piece — pricing not yet announced.",
    availabilityNote: "Exhibition & studio showcase — direct e-commerce opens in a future phase.",
    coverImage: {
      src: "/images/collection-denim.jpg",
      alt: "Editorial lookbook preview of an Indian woman seated in a minimalist wheelchair wearing tailored deep-indigo Freedom Flex Denim with champagne-gold side-seam adaptive zipper pulls.",
      caption: "Freedom Flex Denim — Art-Directed Editorial Preview",
      isEditorialPreview: true,
    },
    gallery: [
      {
        src: "/images/collection-denim.jpg",
        alt: "Editorial lookbook preview of Freedom Flex Denim in deep indigo with champagne-gold side-seam adaptive zippers.",
        caption: "Seated silhouette study — Editorial Preview",
        isEditorialPreview: true,
      },
      {
        src: "/images/philosophy-atelier.jpg",
        alt: "Close-up craft study showing hand-stitched champagne-gold thread and concealed adaptive hardware on an atelier table.",
        caption: "Closure and stitching craftsmanship — Editorial Preview",
        isEditorialPreview: true,
      },
      {
        src: "/images/moment-exhibition.jpg",
        alt: "Gallery showcase atmosphere featuring tailored adaptive garments on minimalist linen dress forms.",
        caption: "Exhibition presentation context — Editorial Preview",
        isEditorialPreview: true,
      },
    ],
    tags: [
      "Adaptive Denim",
      "Freedom Flex Denim",
      "Dual-Side Zippers",
      "Assistive Pull Loops",
      "Flexible Waistband",
      "Verified Showcase",
    ],
    relatedSlugs: [
      "adaptive-handloom-overshirt",
      "inclusive-everyday-co-ord",
      "artisanal-ring-clasp-pouch",
    ],
  },
  {
    id: "prod-adaptive-handloom-overshirt",
    slug: "adaptive-handloom-overshirt",
    title: "Adaptive Handloom Overshirt",
    description:
      "A conceptual adaptive overshirt pairing breathable Indian handloom cotton with concealed magnetic closures and irritation-free flat seams.",
    category: "Adaptive Clothing",
    collectionSlug: "adaptive-clothing",
    collectionTitle: "Adaptive Clothing",
    status: "published",
    visibility: "public",
    createdAt: "2026-01-20T00:00:00.000Z",
    updatedAt: "2026-04-01T00:00:00.000Z",
    publishedAt: "2026-02-10T00:00:00.000Z",
    featured: true,
    verificationStatus: "conceptual",
    verificationLabel: "Conceptual Design",
    tagline: "Architectural drape with discreet one-handed dressing ease.",
    overview:
      "Part of BEIBAC's Adaptive Clothing design pillar, this conceptual overshirt explores how traditional buttoned plackets can be reimagined with concealed magnetic closures and generous sleeve architecture for individuals with limb differences, limited dexterity, or sensory sensitivities.",
    adaptiveFeatures: [
      "Concealed magnetic front placket",
      "Generous sleeve & shoulder mobility",
      "Flat-felled sensory-friendly seams",
      "Tagless neckline finish",
    ],
    materialInfo:
      "Conceptual study in breathable, medium-weight Indian handloom cotton in Warm Ivory. Final fabric sourcing is under studio evaluation.",
    designInspiration:
      "Rooted in New Delhi's tailoring heritage, balancing clean minimalist lines with effortless independent fastening.",
    careInstructions: [
      "Gentle cold wash recommended to preserve natural cotton handloom texture.",
      "Avoid high-heat tumble drying around magnetic closures.",
      "Steam or press lightly on medium heat.",
    ],
    sizeGuideNote:
      "Conceptual design — detailed size matrix will be published when studio prototyping transitions to production.",
    pricingNote: "Conceptual design — pricing not established.",
    availabilityNote: "In design exploration — not currently available for purchase.",
    coverImage: {
      src: "/images/collection-adaptive.jpg",
      alt: "Editorial lookbook preview of a young Indian man with a sleek prosthetic right arm wearing a warm ivory handloom overshirt with a concealed placket and sage-green trousers.",
      caption: "Adaptive Handloom Overshirt — Conceptual Editorial Preview",
      isEditorialPreview: true,
    },
    gallery: [
      {
        src: "/images/collection-adaptive.jpg",
        alt: "Warm ivory adaptive handloom overshirt worn by an Indian model with a prosthetic arm in a sunlit studio.",
        caption: "Front drape and concealed placket — Editorial Preview",
        isEditorialPreview: true,
      },
      {
        src: "/images/moment-textile.jpg",
        alt: "Macro detail of handwoven Indian cotton-silk textiles with delicate champagne-gold thread.",
        caption: "Handloom textile inspiration — Editorial Preview",
        isEditorialPreview: true,
      },
    ],
    tags: [
      "Adaptive Clothing",
      "Magnetic Closures",
      "Handloom Cotton",
      "Conceptual",
    ],
    relatedSlugs: [
      "freedom-flex-denim",
      "inclusive-everyday-co-ord",
      "burgundy-courtyard-jacket",
    ],
  },
  {
    id: "prod-artisanal-ring-clasp-pouch",
    slug: "artisanal-ring-clasp-pouch",
    title: "Artisanal Ring-Clasp Pouch & Stole Set",
    description:
      "Conceptual handcrafted accessories combining Indian embroidery and natural weaves with ergonomic ring-pull clasps for low-dexterity grip.",
    category: "Handmade Accessories",
    collectionSlug: "handmade-accessories",
    collectionTitle: "Handmade Accessories",
    status: "published",
    visibility: "public",
    createdAt: "2026-01-25T00:00:00.000Z",
    updatedAt: "2026-04-01T00:00:00.000Z",
    publishedAt: "2026-02-15T00:00:00.000Z",
    featured: true,
    verificationStatus: "conceptual",
    verificationLabel: "Conceptual Capsule",
    tagline: "Handmade warmth designed for tactile ease and understated elegance.",
    overview:
      "Small accessories often feature tiny clasps and stiff zippers that exclude users with arthritis, tremors, or limited hand dexterity. This conceptual handmade capsule pairs deep burgundy hand-embroidered textiles and sage handwoven cotton with generous ergonomic ring pulls.",
    adaptiveFeatures: [
      "Ergonomic ring-pull clasp",
      "Magnetic interior closure",
      "Lightweight balanced carry",
      "Tactile hand-embroidered finish",
    ],
    materialInfo:
      "Conceptual pairing of hand-embroidered raw textile, brushed brass-toned hardware, and soft handwoven cotton stole.",
    designInspiration:
      "Celebrates Indian artisan needlework while rethinking hardware scale for universal grip comfort.",
    careInstructions: [
      "Spot clean embroidered surfaces gently with a damp soft cloth.",
      "Store flat in breathable cotton dust bags away from direct moisture.",
    ],
    sizeGuideNote:
      "One-size accessible handheld and lap-friendly carry proportions (conceptual specifications).",
    pricingNote: "Conceptual capsule — pricing not established.",
    availabilityNote: "In artisanal study — enquire for future small-batch releases.",
    coverImage: {
      src: "/images/collection-accessories.jpg",
      alt: "Editorial still life of a deep burgundy hand-embroidered pouch with champagne-gold ring clasp, sage-green handwoven cotton stole, and brushed brass cuffs on travertine stone.",
      caption: "Handmade Accessories Study — Conceptual Editorial Preview",
      isEditorialPreview: true,
    },
    gallery: [
      {
        src: "/images/collection-accessories.jpg",
        alt: "Deep burgundy embroidered pouch with ergonomic ring clasp beside sage cotton stole and brass cuffs.",
        caption: "Tactile hardware & weave study — Editorial Preview",
        isEditorialPreview: true,
      },
      {
        src: "/images/philosophy-atelier.jpg",
        alt: "Artisan hands stitching fine champagne-gold thread onto deep burgundy handwoven cotton.",
        caption: "Hand-finishing craft study — Editorial Preview",
        isEditorialPreview: true,
      },
    ],
    tags: [
      "Handmade Accessories",
      "Ergonomic Clasp",
      "Artisanal Craft",
      "Conceptual",
    ],
    relatedSlugs: [
      "freedom-flex-denim",
      "inclusive-everyday-co-ord",
      "burgundy-courtyard-jacket",
    ],
  },
  {
    id: "prod-inclusive-everyday-co-ord",
    slug: "inclusive-everyday-co-ord",
    title: "Inclusive Everyday Cotton Co-ord",
    description:
      "Conceptual relaxed daily wear crafted in warm ivory, sage green, and deep burgundy natural cottons for shared, universal wardrobes.",
    category: "Inclusive Everyday Fashion",
    collectionSlug: "inclusive-everyday-fashion",
    collectionTitle: "Inclusive Everyday Fashion",
    status: "published",
    visibility: "public",
    createdAt: "2026-02-01T00:00:00.000Z",
    updatedAt: "2026-04-01T00:00:00.000Z",
    publishedAt: "2026-02-20T00:00:00.000Z",
    featured: true,
    verificationStatus: "conceptual",
    verificationLabel: "Conceptual Line",
    tagline: "Soft natural weaves tailored for standing and seated grace alike.",
    overview:
      "Inclusive Everyday Fashion imagines a wardrobe where adaptive design is indistinguishable from contemporary Indian daily wear. Relaxed proportions, soft breathable cottons, and adjustable waist geometry allow the same silhouette to serve diverse bodies with quiet confidence.",
    adaptiveFeatures: [
      "Adjustable waist and drape proportions",
      "Breathable natural cotton weaves",
      "Tagless sensory-mindful interior",
      "Standing & seated silhouette balance",
    ],
    materialInfo:
      "Conceptual study in lightweight breathable Indian cotton in BEIBAC's signature Warm Ivory, Sage Green, and Deep Burgundy palette.",
    designInspiration:
      "Everyday Indian warmth and unhurried elegance — designed to feel natural from morning routines to evening gatherings.",
    careInstructions: [
      "Cold gentle wash with mild plant-based detergent.",
      "Dry flat or line dry in shade to retain soft drape.",
    ],
    sizeGuideNote:
      "Universal relaxed sizing study — final measurement charts pending studio testing.",
    pricingNote: "Conceptual line — pricing not established.",
    availabilityNote: "Design direction preview — not yet available for direct order.",
    coverImage: {
      src: "/images/collection-everyday.jpg",
      alt: "Editorial portrait of two diverse young Indian adults — one seated in a sleek wheelchair and one standing — wearing relaxed warm ivory, sage green, and deep burgundy handloom cotton silhouettes.",
      caption: "Inclusive Everyday Co-ord — Conceptual Editorial Preview",
      isEditorialPreview: true,
    },
    gallery: [
      {
        src: "/images/collection-everyday.jpg",
        alt: "Two diverse Indian models wearing relaxed warm ivory, sage green, and burgundy handloom cotton everyday fashion.",
        caption: "Shared wardrobe silhouette — Editorial Preview",
        isEditorialPreview: true,
      },
      {
        src: "/images/moment-textile.jpg",
        alt: "Flowing deep burgundy and warm ivory handloom cotton-silk fabric catching natural golden sunlight.",
        caption: "Fabric drape study — Editorial Preview",
        isEditorialPreview: true,
      },
    ],
    tags: [
      "Inclusive Everyday Fashion",
      "Universal Wear",
      "Natural Cotton",
      "Conceptual",
    ],
    relatedSlugs: [
      "freedom-flex-denim",
      "adaptive-handloom-overshirt",
      "artisanal-ring-clasp-pouch",
    ],
  },
  {
    id: "prod-burgundy-courtyard-jacket",
    slug: "burgundy-courtyard-jacket",
    title: "Deep Burgundy Adaptive Courtyard Jacket",
    description:
      "A conceptual tailored Indian kurta-jacket in BEIBAC's signature Deep Burgundy featuring subtle champagne-gold magnetic closures and seated-length hem geometry.",
    category: "Adaptive Clothing",
    collectionSlug: "adaptive-clothing",
    collectionTitle: "Adaptive Clothing",
    status: "published",
    visibility: "public",
    createdAt: "2026-02-05T00:00:00.000Z",
    updatedAt: "2026-04-01T00:00:00.000Z",
    publishedAt: "2026-02-25T00:00:00.000Z",
    featured: false,
    verificationStatus: "conceptual",
    verificationLabel: "Editorial Concept",
    tagline: "Occasion-ready Indian tailoring calibrated for effortless seated poise.",
    overview:
      "Envisioned as an editorial statement piece for BEIBAC's adaptive tailoring vision, the Deep Burgundy Courtyard Jacket pairs structured collar lines with a cropped, wrinkle-mindful back hem that sits smoothly in a wheelchair while maintaining crisp proportion when standing.",
    adaptiveFeatures: [
      "Subtle magnetic front closures",
      "Seated-length tailored back hem",
      "Easy-entry sleeve gussets",
      "Soft breathable cotton-silk lining",
    ],
    materialInfo:
      "Conceptual handloom cotton-silk weave in Deep Burgundy (#682D40) accented with matte champagne-gold fastening details.",
    designInspiration:
      "Sunlit New Delhi modernist architecture and the quiet strength of ceremonial Indian handloom jackets.",
    careInstructions: [
      "Dry clean recommended for structured cotton-silk concepts.",
      "Store on wide padded hangers to maintain shoulder structure.",
    ],
    sizeGuideNote:
      "Editorial concept piece — bespoke and standard sizing specifications pending production phase.",
    pricingNote: "Editorial concept — pricing not established.",
    availabilityNote: "Editorial concept study — enquire for bespoke or showcase interest.",
    coverImage: {
      src: "/images/hero-editorial.jpg",
      alt: "Indian woman seated in a minimalist matte-charcoal wheelchair wearing a tailored deep burgundy handloom jacket with subtle champagne-gold magnetic closures and warm ivory linen trousers.",
      caption: "Deep Burgundy Courtyard Jacket — Conceptual Editorial Preview",
      isEditorialPreview: true,
    },
    gallery: [
      {
        src: "/images/hero-editorial.jpg",
        alt: "Tailored deep burgundy handloom jacket worn with flowing ivory linen trousers in a sunlit New Delhi courtyard.",
        caption: "Editorial silhouette study — Editorial Preview",
        isEditorialPreview: true,
      },
      {
        src: "/images/philosophy-atelier.jpg",
        alt: "Close-up of deep burgundy handwoven cotton with champagne-gold thread and concealed magnetic closure.",
        caption: "Atelier closure detail — Editorial Preview",
        isEditorialPreview: true,
      },
    ],
    tags: [
      "Adaptive Clothing",
      "Deep Burgundy",
      "Magnetic Closures",
      "Seated Tailoring",
      "Conceptual",
    ],
    relatedSlugs: [
      "freedom-flex-denim",
      "adaptive-handloom-overshirt",
      "artisanal-ring-clasp-pouch",
    ],
  },
];
