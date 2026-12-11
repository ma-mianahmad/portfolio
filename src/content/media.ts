import { z } from 'astro/zod';

export const mediaFile = z.string().regex(/^\/media\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/);
export const documentFile = z.string().regex(/^\/files\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-][a-zA-Z0-9_.-]*\.pdf$/i);
export const media = z.object({
  image: mediaFile,
  alt: z.string().trim().min(1),
  caption: z.string().trim().min(1).optional(),
});
