import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { media } from './content/media';

const articles = defineCollection({
  loader: glob({ base: './src/content/articles', pattern: '*.md' }),
  schema: z.object({
    title: z.string().min(1),
    summary: z.string().min(1),
    category: z.string().min(1),
    publishDate: z.iso.date().optional(),
    updatedDate: z.iso.date().optional(),
    seoDescription: z.string().min(1).optional(),
    cover: media.optional(),
    legacyPath: z.string().regex(/^[a-z0-9_]+\.html$/).optional(),
    published: z.boolean().default(false),
  }),
});

export const collections = { articles };
