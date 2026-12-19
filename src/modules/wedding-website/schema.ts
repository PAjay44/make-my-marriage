import { z } from "zod";

export const websiteTemplates = [
  "editorial-ivory",
  "classic-heritage",
  "modern-minimal",
] as const;
export const templateSchema = z.enum(websiteTemplates);
export type WebsiteTemplate = z.infer<typeof templateSchema>;
export const templateNames: Record<WebsiteTemplate, string> = {
  "editorial-ivory": "Editorial Ivory",
  "classic-heritage": "Classic Heritage",
  "modern-minimal": "Modern Minimal",
};

export type WebsiteContent = {
  template: WebsiteTemplate;
  coupleName: string;
  headline: string;
  weddingDate: string;
  location: string;
  story: string;
  storyTitle?: string;
  venue: string;
  dressCode: string;
  welcomeMessage: string;
  publicEventIds: string[];
  timeZone?: string;
  coverId?: string;
};

export type Website = {
  _id: string;
  draft: WebsiteContent;
  published?: WebsiteContent;
  slug?: string;
  version: number;
  updatedAt: Date;
};

export const draftSchema = z.object({
  template: templateSchema,
  coupleName: z.string().trim().min(1).max(200),
  headline: z.string().trim().min(1).max(200),
  weddingDate: z.iso.date(),
  location: z.string().trim().min(1).max(254),
  story: z.string().trim().max(5000),
  storyTitle: z.string().trim().max(120).optional(),
  venue: z.string().trim().max(500),
  dressCode: z.string().trim().max(300),
  welcomeMessage: z.string().trim().max(1000),
  publicEventIds: z.array(z.string().max(100)).max(200),
  timeZone: z
    .string()
    .max(100)
    .optional()
    .refine((zone) => {
      if (!zone) return true;
      try {
        new Intl.DateTimeFormat("en", { timeZone: zone });
        return true;
      } catch {
        return false;
      }
    }, "Choose a valid timezone."),
  coverId: z.uuid().optional(),
});

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Use at least 3 characters.")
  .max(70, "Use 70 characters or fewer.")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use letters, numbers and single hyphens.",
  );
