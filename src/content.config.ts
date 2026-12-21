import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";
import { blogLoader } from "./core/content/blogLoader";

const base = "./src/content/blog";
const localImage = z.string().regex(/^\/(?!\/)[^\\?#]+$/);

const blog = defineCollection({
  loader: blogLoader(glob({ pattern: "**/*.{md,mdx}", base }), base),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    seoTitle: z.string().optional(),
    seoDescription: z.string().optional(),
    seoKeywords: z.array(z.string()).default([]),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    cover: z.string().optional(),
    gallery: z.array(z.object({
      src: localImage,
      thumb: localImage.optional(),
      alt: z.string().trim().min(1),
      source: z.string().trim().min(1),
      sourceUrl: z.string().url().regex(/^https?:\/\//).optional()
    })).default([]),
    tags: z.array(z.string()).default([]),
    category: z.enum(["tech", "anime", "life"]).default("tech"),
    draft: z.boolean().default(false)
  })
});

export const collections = { blog };
