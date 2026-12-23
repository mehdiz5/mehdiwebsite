import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const library = defineCollection({
  loader: glob({ base: './content', pattern: process.env.PAGES_BUILD==='true'
    ? ['**/*.md','!knowledge/**'] : '**/*.md' }),
  schema: z.object({
    title: z.string().trim().min(1),
    cv: z.string().optional(),
    repo: z.string().url().optional(),
    authors: z.string().optional(),
    paper: z.string().url().optional(),
    description: z.string().optional(),
    cover: z.string().regex(/^\/(?!\/).+/).optional(),
    date: z.coerce.date().optional(),
    priority: z.number().int().nonnegative().default(0),
    label: z.union([z.string(), z.number()]).transform(String).optional(),
    tags: z.array(z.string()).default([]),
    category: z.string().optional(),
    lang: z.enum(['en', 'fr', 'ar']).default('en'),
    draft: z.boolean().default(false),
    sample: z.boolean().default(false),
  }),
});

export const collections = { library };
