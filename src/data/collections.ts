import type { CollectionItem } from "@/types";

export const COLLECTIONS_HEADER = {
  eyebrow: "Featured Collections",
  headline: "Thoughtfully Engineered. Handcrafted in Spirit.",
  description:
    "Explore BEIBAC's core design pillars — from our showcased Freedom Flex Denim to conceptual adaptive capsules currently in development in New Delhi.",
  transparencyNote:
    "Visuals below are art-directed editorial previews representing BEIBAC's design direction while full studio lookbooks are catalogued.",
} as const;

export const FEATURED_COLLECTIONS: CollectionItem[] = [
  {
    id: "adaptive-clothing",
    slug: "adaptive-clothing",
    title: "Adaptive Clothing",
    category: "Core Pillar",
    status: "conceptual",
    statusLabel: "Conceptual Capsule",
    tagline: "Architectural ease with concealed accessibility.",
    description:
      "Structured Indian and contemporary silhouettes re-engineered with hidden magnetic plackets, wider sleeve openings, and sensory-friendly natural cotton linings for effortless one-handed or assisted dressing.",
    adaptiveFeatures: [
      "Concealed magnetic front closures",
      "Flat-felled, irritation-free interior seams",
      "Breathable handloom cotton & linen weaves",
    ],
    craftOrigin: "Designed in New Delhi",
    image: {
      src: "/images/collection-adaptive.jpg",
      alt: "Editorial lookbook portrait of a young Indian man with a sleek prosthetic right arm wearing a tailored warm ivory handloom overshirt with a concealed placket and sage-green trousers.",
      isEditorialPlaceholder: true,
    },
  },
  {
    id: "freedom-flex-denim",
    slug: "freedom-flex-denim",
    title: "Freedom Flex Denim",
    category: "Signature Showcase",
    status: "showcase",
    statusLabel: "Brand Showcase",
    tagline: "Tailored denim engineered for seated comfort and movement.",
    description:
      "BEIBAC's signature adaptive denim showcase — reimagining classic indigo denim with flexible stretch construction, higher back-rise seated geometry, and discreet side-seam openings with ergonomic pulls.",
    adaptiveFeatures: [
      "High-back seated-fit waist engineering",
      "Easy-grip side-seam adaptive closures",
      "Soft-touch flexible stretch indigo denim",
    ],
    craftOrigin: "BEIBAC Signature Showcase",
    image: {
      src: "/images/collection-denim.jpg",
      alt: "Eye-level editorial lookbook portrait of an Indian woman seated in a minimalist wheelchair wearing deep-indigo tailored Freedom Flex Denim with champagne-gold side-seam zipper pulls and a warm ivory handloom shirt.",
      isEditorialPlaceholder: true,
    },
  },
  {
    id: "handmade-accessories",
    slug: "handmade-accessories",
    title: "Handmade Accessories",
    category: "Artisanal Craft",
    status: "conceptual",
    statusLabel: "Artisanal Capsule",
    tagline: "Tactile Indian craftsmanship with accessible closures.",
    description:
      "Small-batch handcrafted pouches, woven stoles, and tactile accents designed with ergonomic ring clasps, magnetic snaps, and lightweight finishes that pair functional ease with quiet luxury.",
    adaptiveFeatures: [
      "Ergonomic ring-pull & magnetic clasps",
      "Hand-embroidered natural textiles",
      "Lightweight, accessible everyday carry",
    ],
    craftOrigin: "Handcrafted Detail Study",
    image: {
      src: "/images/collection-accessories.jpg",
      alt: "Editorial still life of handcrafted accessories on warm travertine stone: a deep burgundy hand-embroidered silk pouch with a champagne-gold ring clasp, a sage-green woven cotton stole, and brushed brass cuff bracelets.",
      isEditorialPlaceholder: true,
    },
  },
  {
    id: "inclusive-everyday-fashion",
    slug: "inclusive-everyday-fashion",
    title: "Inclusive Everyday Fashion",
    category: "Universal Wear",
    status: "conceptual",
    statusLabel: "Conceptual Line",
    tagline: "Timeless daily silhouettes designed for every body.",
    description:
      "Relaxed, dignified everyday pieces in warm ivory, sage, and deep burgundy natural textiles — built for shared wardrobes where adaptive functionality blends invisibly into modern daily style.",
    adaptiveFeatures: [
      "Adjustable waist and drape proportions",
      "Tagless collars & breathable weaves",
      "Universal silhouettes for standing and seated wear",
    ],
    craftOrigin: "New Delhi Studio Direction",
    image: {
      src: "/images/collection-everyday.jpg",
      alt: "Editorial portrait of two diverse Indian adults — a smiling woman in a sleek wheelchair and a standing friend — wearing relaxed warm ivory, sage green, and deep burgundy handloom cotton everyday silhouettes.",
      isEditorialPlaceholder: true,
    },
  },
];
