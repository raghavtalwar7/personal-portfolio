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
    year: z.string().optional(),
    summary: z.string(),
    stack: z.array(z.string()),
    theme: z.enum(['lime', 'sun', 'blue', 'coral']),
    demo: z.boolean().default(true),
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
      location: z.string().optional(),
      summary: z.string().optional(),
      highlight: z.string().optional(),
      link: z.url().optional(),
    })),
    awards: z.array(z.object({
      title: z.string(),
      distinction: z.string().optional(),
      period: z.string().optional(),
      issuer: z.string().optional(),
    })).default([]),
    certifications: z.array(z.object({
      title: z.string(),
      issuer: z.string(),
      period: z.string(),
    })).default([]),
    experience: z.array(z.object({
      organization: z.string(),
      roles: z.array(z.object({
        role: z.string(),
        period: z.string(),
        summary: z.string(),
        achievements: z.array(z.string()).min(3).max(6),
        technologies: z.array(z.string()).default([]),
        results: z.array(z.string()).default([]),
      })).min(1),
    })),
  }),
});

export const collections = { projects, profile };
