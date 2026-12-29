import type { MomentItem } from "@/types";

export const MOMENTS_HEADER = {
  eyebrow: "BEIBAC Moments",
  headline: "Inside the Atelier & On the Floor.",
  description:
    "A curated visual journal of tactile craftsmanship, adaptive silhouettes, exhibition atmospheres, and everyday elegance. Follow @beibac.in for live studio updates.",
} as const;

export const BEIBAC_MOMENTS: MomentItem[] = [
  {
    id: "moment-hero-study",
    title: "Courtyard Light & Tailored Ease",
    category: "Editorial",
    mediaType: "image",
    src: "/images/hero-editorial.jpg",
    alt: "Editorial portrait of an Indian woman seated in a minimalist charcoal wheelchair wearing a deep burgundy handloom jacket and warm ivory linen trousers in a sunlit New Delhi courtyard.",
    caption:
      "Deep burgundy handloom tailoring paired with flowing ivory linen — designed for effortless poise.",
    location: "New Delhi · Editorial Preview",
    aspectClass: "aspect-[16/10]",
    isEditorialPreview: true,
  },
  {
    id: "moment-atelier-stitch",
    title: "The Champagne-Gold Thread",
    category: "Craftsmanship",
    mediaType: "image",
    src: "/images/philosophy-atelier.jpg",
    alt: "Master tailor's hands stitching fine champagne-gold thread onto deep burgundy handwoven cotton beside concealed magnetic snaps and brass shears.",
    caption:
      "Every concealed magnetic closure is finished by hand so accessibility feels as refined as couture.",
    location: "Atelier Study · Editorial Preview",
    aspectClass: "aspect-[3/4]",
    isEditorialPreview: true,
  },
  {
    id: "moment-exhibition-gallery",
    title: "Curated Showcase Atmosphere",
    category: "Exhibition",
    mediaType: "image",
    src: "/images/moment-exhibition.jpg",
    alt: "Sunlit New Delhi exhibition gallery displaying deep burgundy, ivory, and indigo adaptive garments on minimalist raw linen dress forms.",
    caption:
      "Presenting adaptive silhouettes in calm, gallery-inspired spaces where craft and function invite closer conversation.",
    location: "Exhibition Preview · New Delhi",
    aspectClass: "aspect-[4/3]",
    isEditorialPreview: true,
  },
  {
    id: "moment-denim-flex",
    title: "Freedom Flex Denim Study",
    category: "Editorial",
    mediaType: "image",
    src: "/images/collection-denim.jpg",
    alt: "Indian woman seated gracefully in a minimalist wheelchair wearing deep-indigo adaptive stretch denim with champagne-gold side-seam pulls.",
    caption:
      "Seated-fit geometry and discreet side-seam openings bring timeless denim back to everyday independence.",
    location: "Freedom Flex Showcase · Editorial Preview",
    aspectClass: "aspect-[3/4]",
    isEditorialPreview: true,
  },
  {
    id: "moment-textile-weave",
    title: "Handloom Weave & Movement",
    category: "Craftsmanship",
    mediaType: "image",
    src: "/images/moment-textile.jpg",
    alt: "Macro study of flowing deep burgundy and warm ivory handwoven cotton-silk fabric catching golden sunlight with a delicate champagne-gold embroidered thread line.",
    caption:
      "Natural Indian weaves chosen for breathability, gentle drape, and sensory comfort against the skin.",
    location: "Textile Archive · Editorial Preview",
    aspectClass: "aspect-[3/4]",
    isEditorialPreview: true,
  },
  {
    id: "moment-accessories-craft",
    title: "Tactile Closures & Brass Detail",
    category: "Craftsmanship",
    mediaType: "image",
    src: "/images/collection-accessories.jpg",
    alt: "Handcrafted deep burgundy embroidered silk pouch with champagne-gold ring clasp, sage-green woven stole, and brushed brass cuffs on warm travertine stone.",
    caption:
      "Ergonomic ring pulls and hand-embroidered textures crafted for easy grip and understated warmth.",
    location: "Accessories Study · Editorial Preview",
    aspectClass: "aspect-[3/4]",
    isEditorialPreview: true,
  },
];
