import type { PhilosophyPrinciple } from "@/types";

export const PHILOSOPHY_INTRO = {
  eyebrow: "Our Philosophy",
  headline: "Clothing should honour the body you inhabit — never ask you to adapt to it.",
  lead: "Founded in New Delhi in 2025, BEIBAC — Brand Embraces Inner Beauty & Confidence — exists at the intersection of Indian craftsmanship and thoughtful adaptive engineering. Every seam, closure, and silhouette begins with listening.",
  editorialImage: {
    src: "/images/philosophy-atelier.jpg",
    alt: "Close-up of an Indian tailor's hands stitching fine champagne-gold thread onto deep burgundy handwoven cotton fabric beside concealed magnetic closures, brass shears, and natural linen swatches.",
    caption: "Atelier Craft Study — Editorial Preview",
  },
} as const;

export const PHILOSOPHY_PRINCIPLES: PhilosophyPrinciple[] = [
  {
    id: "inclusivity",
    number: "01",
    title: "Inclusivity",
    subtitle: "Universal design, never an afterthought",
    description:
      "We reject the divide between 'functional' and 'fashionable'. BEIBAC garments are conceived for diverse bodies, abilities, and sensory needs — crafted so that accessibility is seamlessly integrated into contemporary Indian silhouettes.",
    craftNote: "Co-created with community voices",
  },
  {
    id: "independence",
    number: "02",
    title: "Independence",
    subtitle: "Effortless dressing on your own terms",
    description:
      "Dressing is one of the most personal rituals of the day. Through discreet magnetic closures, ergonomic pulls, seated-fit tailoring, and thoughtful openings, our designs restore autonomy without ever drawing clinical attention.",
    craftNote: "Dignity in every fastening",
  },
  {
    id: "comfort",
    number: "03",
    title: "Comfort",
    subtitle: "Breathable textiles, zero compromise",
    description:
      "From flat, irritation-free seams and tagless finishes to breathable natural Indian cottons and flexible weaves, every fabric choice prioritizes all-day ease — whether seated, in motion, or resting.",
    craftNote: "Sensory-mindful natural weaves",
  },
  {
    id: "confidence",
    number: "04",
    title: "Confidence",
    subtitle: "Inner beauty, expressed outwardly",
    description:
      "True elegance is felt before it is seen. When clothing fits with grace and moves without friction, it lets the wearer's presence, identity, and self-assurance take centre stage.",
    craftNote: "Tailored for poise and presence",
  },
];
