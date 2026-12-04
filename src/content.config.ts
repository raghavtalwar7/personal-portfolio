import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/projects' }),
  schema: z.object({
    order: z.number(),
    title: z.string(),
    short: z.string(),
    category: z.string(),
    year: z.string(),
    summary: z.string(),
    stack: z.array(z.string()),
    theme: z.enum(['lime', 'sun', 'blue', 'coral']),
    links: z.array(z.object({ label: z.string(), href: z.url() })),
  }),
});

const profile = defineCollection({
  loader: glob({ pattern: 'profile.md', base: './src/content' }),
  schema: z.object({
    name: z.string(),
    role: z.string(),
    intro: z.string(),
    email: z.email(),
    github: z.url(),
    linkedin: z.url(),
    education: z.array(z.object({
      school: z.string(),
      degree: z.string(),
      period: z.string(),
      summary: z.string(),
      highlight: z.string(),
      link: z.url().optional(),
    })),
    experience: z.array(z.object({
      organization: z.string(),
      role: z.string(),
      period: z.string(),
      summary: z.string(),
    })),
  }),
});

export const collections = { projects, profile };
