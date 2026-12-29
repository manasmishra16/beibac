export type ContentVerificationStatus =
  | "verified"
  | "showcase"
  | "conceptual";

export type RecordVisibility = "public" | "private";
export type PublishStatus = "published" | "draft" | "archived";

export interface MediaReference {
  src: string;
  alt: string;
  caption?: string;
  isEditorialPreview: boolean;
  mediaType?: "image" | "video";
}

/**
 * Shared Supabase-ready base contract for future database records.
 */
export interface BaseRecord {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  status: PublishStatus;
  visibility: RecordVisibility;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
  featured: boolean;
  coverImage?: MediaReference;
  media?: MediaReference[];
  tags: string[];
  sourceUrl?: string;
}

export interface NavItem {
  label: string;
  href: string;
}

export interface SocialLink {
  name: "Instagram" | "LinkedIn";
  handle: string;
  url: string;
  ariaLabel: string;
}

export interface PhilosophyPrinciple {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  description: string;
  craftNote: string;
}

export interface CollectionItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  status: ContentVerificationStatus;
  statusLabel: string;
  tagline: string;
  description: string;
  adaptiveFeatures: string[];
  craftOrigin: string;
  image: {
    src: string;
    alt: string;
    isEditorialPlaceholder: boolean;
  };
}

export interface ProductRecord extends BaseRecord {
  collectionSlug: string;
  collectionTitle: string;
  verificationStatus: ContentVerificationStatus;
  verificationLabel: string;
  tagline: string;
  overview: string;
  adaptiveFeatures: string[];
  verifiedHighlights?: string[];
  materialInfo: string;
  designInspiration: string;
  careInstructions: string[];
  sizeGuideNote: string;
  pricingNote: string;
  availabilityNote: string;
  gallery: MediaReference[];
  relatedSlugs: string[];
}

export type JourneyCategory =
  | "Exhibitions"
  | "Product Development"
  | "Collaborations"
  | "Awareness Campaigns"
  | "Workshops"
  | "Media Coverage"
  | "Achievements"
  | "Community Initiatives";

export interface JourneyMilestone extends BaseRecord {
  year: string;
  period: string;
  location: string;
  category: JourneyCategory;
  summary: string;
  significance: string;
  details: string[];
  socialLinks?: { label: string; url: string }[];
}

export type EventLifecycle = "upcoming" | "ongoing" | "previous";
export type EventCategory =
  | "Exhibition"
  | "Inclusion Summit"
  | "Community Meet"
  | "Education Dialogue"
  | "Workshop"
  | "Product Showcase";

export interface BrandEvent extends BaseRecord {
  dateISO: string;
  endDateISO?: string;
  displayDate: string;
  displayTime?: string;
  location: string;
  city: string;
  lifecycle: EventLifecycle;
  category: EventCategory;
  imageSrc: string;
  imageAlt: string;
  isEditorialPreview: boolean;
  registrationUrl?: string;
  isVerified: boolean;
  participation: string;
  objectives: string[];
  outcomes: string[];
  collaborators: string[];
  relatedSocialLinks?: { label: string; url: string }[];
  relatedEventSlugs: string[];
}

export interface ImpactDimension {
  id: string;
  key:
    | "people_reached"
    | "events_organised"
    | "exhibitions_attended"
    | "cities_covered"
    | "products_developed"
    | "organisations_partnered"
    | "community_initiatives";
  label: string;
  /** Null until verified live metrics are connected via Supabase */
  verifiedValue: number | null;
  missionHeadline: string;
  missionStatement: string;
}

export interface CityImpactRecord {
  id: string;
  city: string;
  state: string;
  /** SVG map coordinates (0-400 x 0-460) */
  x: number;
  y: number;
  isVerified: boolean;
  role: string;
  summary: string;
  activities: string[];
}

export type MomentCategory =
  | "All"
  | "Editorial"
  | "Craftsmanship"
  | "Exhibition";

export interface MomentItem {
  id: string;
  title: string;
  category: Exclude<MomentCategory, "All">;
  mediaType: "image" | "video";
  src: string;
  alt: string;
  caption: string;
  location: string;
  aspectClass: string;
  isEditorialPreview: boolean;
  albumSlug?: string;
  year?: string;
  eventSlug?: string;
}

export interface MediaAlbum extends BaseRecord {
  year: string;
  itemCount: number;
  eventSlug?: string;
}

export type JournalCategory =
  | "Adaptive Fashion"
  | "Inclusive Design"
  | "Accessibility"
  | "Behind the Scenes"
  | "BEIBAC Updates"
  | "Community Stories"
  | "Innovation"
  | "Handmade Craftsmanship";

export interface ArticleSection {
  id: string;
  heading: string;
  paragraphs: string[];
}

export interface JournalArticle extends BaseRecord {
  category: JournalCategory;
  readingTimeMinutes: number;
  authorLabel: string;
  editorialLabel: string;
  excerpt: string;
  sections: ArticleSection[];
  relatedSlugs: string[];
}

export interface CollaborationPartnerType {
  id: string;
  title: string;
  shortTitle: string;
  description: string;
  collaborationScope: string;
}

export interface TeamMemberRecord extends BaseRecord {
  role: string;
  bio: string;
}

export interface ProjectRecord extends BaseRecord {
  phase: string;
}

export interface PartnershipRecord extends BaseRecord {
  partnerType: string;
}

export interface EnquiryRecord {
  id: string;
  type: "general" | "product" | "partnership" | "media" | "feedback";
  name: string;
  email: string;
  organisation?: string;
  subject?: string;
  message: string;
  createdAt: string;
}

export interface DocumentRecord extends BaseRecord {
  fileType: string;
  documentYear: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface SearchResultItem {
  id: string;
  type: "Product" | "Event" | "Journey" | "Journal" | "Page";
  title: string;
  subtitle: string;
  href: string;
  badge?: string;
}
