import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(10, "Password must be at least 10 characters.")
      .regex(/[A-Z]/, "Include at least one uppercase letter.")
      .regex(/[0-9]/, "Include at least one number."),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const publicEnquirySchema = z.object({
  type: z.enum(["general", "product", "partnership", "media", "feedback"]),
  fullName: z.string().trim().min(2, "Full name is required.").max(120),
  email: z.string().trim().email("Please enter a valid email address.").max(180),
  organisation: z.string().trim().max(160).optional().default(""),
  subject: z.string().trim().max(200).optional().default(""),
  productSlug: z.string().trim().max(120).optional().default(""),
  message: z
    .string()
    .trim()
    .min(10, "Please share at least 10 characters in your message.")
    .max(3000),
  consentGiven: z.literal(true, {
    message: "Please confirm consent so BEIBAC can respond to your enquiry.",
  }),
  /** Honeypot field — must remain empty */
  website: z.string().max(0).optional().default(""),
});

export const publicCollaborationSchema = z.object({
  partnershipType: z.string().trim().min(2).max(120),
  fullName: z.string().trim().min(2, "Full name is required.").max(120),
  email: z.string().trim().email("Please enter a valid email address.").max(180),
  organisation: z.string().trim().max(160).optional().default(""),
  city: z.string().trim().max(100).optional().default(""),
  proposalTitle: z.string().trim().min(3, "Proposal subject is required.").max(200),
  proposalDetails: z
    .string()
    .trim()
    .min(15, "Please describe your proposal in at least 15 characters.")
    .max(4000),
  timeline: z.string().trim().max(120).optional().default(""),
  consentGiven: z.literal(true, {
    message: "Please confirm consent for BEIBAC to review your proposal.",
  }),
  website: z.string().max(0).optional().default(""),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address.").max(180),
  sourcePage: z.string().trim().max(120).optional().default("/"),
  website: z.string().max(0).optional().default(""),
});

export const adminEventSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Slug must contain only lowercase letters, numbers, and hyphens."),
  title: z.string().trim().min(3, "Event title is required.").max(200),
  description: z.string().trim().min(10, "Description is required.").max(5000),
  category: z.string().trim().min(2).max(80),
  lifecycle: z.enum(["upcoming", "ongoing", "previous"]),
  workflowStatus: z.enum([
    "DRAFT",
    "IN_REVIEW",
    "APPROVED",
    "SCHEDULED",
    "PUBLISHED",
    "ARCHIVED",
  ]),
  visibility: z.enum(["PRIVATE", "TEAM_ONLY", "PUBLIC"]),
  featured: z.boolean().default(false),
  showInJourney: z.boolean().default(false),
  showInGallery: z.boolean().default(false),
  eventDate: z.string().min(4, "Event date is required."),
  displayDate: z.string().trim().min(2).max(80),
  displayTime: z.string().trim().max(80).optional().default(""),
  location: z.string().trim().min(2, "Venue/location is required.").max(200),
  city: z.string().trim().min(2).max(100),
  coverImageUrl: z.string().trim().max(500).optional().default(""),
  coverImageAlt: z.string().trim().max(300).optional().default(""),
  registrationUrl: z.string().trim().max(500).optional().default(""),
  participation: z.string().trim().max(2000).optional().default(""),
  objectives: z.array(z.string().trim().min(1)).default([]),
  outcomes: z.array(z.string().trim().min(1)).default([]),
  collaborators: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        role: z.string().trim().optional().default(""),
        isPublic: z.boolean().default(true),
      })
    )
    .default([]),
  tags: z.array(z.string().trim().min(1)).default([]),
  // Strictly confidential fields — stored only in `event_private_details`
  privateNotes: z.string().trim().max(5000).optional().default(""),
  internalBudget: z.number().nonnegative().nullable().optional(),
  actualExpense: z.number().nonnegative().nullable().optional(),
  changeSummary: z.string().trim().max(300).optional().default(""),
});
