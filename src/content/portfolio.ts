import { getCollection, type CollectionEntry } from 'astro:content';
import { z } from 'astro/zod';
import { documentFile, media } from './media';
import rawAchievements from '../data/achievements.json';
import rawAreas from '../data/areas.json';
import rawCareer from '../data/career.json';
import rawPersonalProjects from '../data/personal-projects.json';
import rawProfile from '../data/profile.json';
import rawProjects from '../data/projects.json';
import rawPins from '../data/whats-new.json';

const text = z.string().trim().min(1);
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const icon = z.string().regex(/^[a-z]+$/);
const webUrl = z.url({ protocol: /^https?$/ });
const order = z.number().int().default(0);
const published = z.boolean().default(false);
const projectSlugs = z.array(slug).default([]);
const year = z.number().int().min(1900).max(2100);

const label = z.object({ title: text, icon });
const profileSchema = z.object({
  name: text,
  greeting: text,
  headline: text,
  intro: text,
  about: text,
  location: text.optional(),
  experienceLabel: text.optional(),
  photo: media.optional(),
  focusAreas: z.array(label),
  interests: z.array(text).default([]),
  education: z.array(z.object({ title: text, detail: text.optional() })).default([]),
  contacts: z.object({
    email: z.email().optional(),
    linkedin: webUrl.optional(),
    github: webUrl.optional(),
    cv: documentFile.optional(),
  }),
});

const achievementSchema = label.extend({ id: slug, summary: text, order, published });
const areaSchema = label.extend({
  slug, summary: text, responsibilities: z.array(text),
  relatedProjectSlugs: projectSlugs, order, published,
});
const projectSchema = label.extend({
  slug, summary: text, area: slug.optional(), status: text.optional(),
  problem: text.optional(), solution: text.optional(),
  contribution: text.optional(), impact: text.optional(),
  cover: media.optional(), screenshots: z.array(media).default([]),
  liveUrl: webUrl.optional(), featured: z.boolean().default(false),
  publishDate: z.iso.date().optional(), order, published,
  legacyPath: z.string().regex(/^[a-z0-9_]+\.html$/).optional(),
});
const careerSchema = z.object({
  slug, employer: text, title: text, startYear: year, endYear: year.optional(),
  current: z.boolean().default(false), summary: text, shortSummary: text.optional(), responsibilities: z.array(text),
  relatedProjectSlugs: projectSlugs, order, published,
}).refine((role) => !role.endYear || (role.endYear >= role.startYear && !role.current));
const pinsSchema = z.object({
  pinnedArticleSlug: slug.optional(),
  pinnedProject: z.object({ kind: z.enum(['work', 'personal-projects']), slug }).optional(),
});

function publicEntries<T extends { published: boolean; order: number }>(
  entries: T[],
  key: (entry: T) => string,
) {
  const keys = entries.map(key);
  if (new Set(keys).size !== keys.length) throw new Error('Duplicate content ID: ' + keys.join(', '));
  return entries.filter((entry) => entry.published)
    .sort((a, b) => a.order - b.order || key(a).localeCompare(key(b)));
}

export type Project = z.infer<typeof projectSchema>;
export type Area = z.infer<typeof areaSchema>;
export type CareerRole = z.infer<typeof careerSchema>;
export type Article = CollectionEntry<'articles'>;
export type ProfileTab = 'about' | 'education' | 'contact';

const allAreas = areaSchema.array().parse(rawAreas);
const allProjects = projectSchema.array().parse(rawProjects);
const allPersonalProjects = projectSchema.array().parse(rawPersonalProjects);
const allCareer = careerSchema.array().parse(rawCareer);

function validateReferences() {
  const projectSlugs = new Set(allProjects.map((project) => project.slug));
  const areaSlugs = new Set(allAreas.map((area) => area.slug));

  for (const entry of [...allAreas, ...allCareer]) {
    for (const projectSlug of entry.relatedProjectSlugs) {
      if (!projectSlugs.has(projectSlug)) {
        throw new Error(`Unknown related project "${projectSlug}" in "${entry.slug}".`);
      }
    }
  }

  for (const project of [...allProjects, ...allPersonalProjects]) {
    if (project.area && !areaSlugs.has(project.area)) {
      throw new Error(`Unknown product area "${project.area}" in project "${project.slug}".`);
    }
  }
}

validateReferences();

export const profile = profileSchema.parse(rawProfile);
export const achievements = publicEntries(achievementSchema.array().parse(rawAchievements), (entry) => entry.id).slice(0, 4);
export const areas = publicEntries(allAreas, (entry) => entry.slug);
export const projects = publicEntries(allProjects, (entry) => entry.slug);
export const personalProjects = publicEntries(allPersonalProjects, (entry) => entry.slug);
export const career = publicEntries(allCareer, (entry) => entry.slug);
export const pins = pinsSchema.parse(rawPins);

export function articleDate(article: Article) {
  return article.data.publishDate ?? article.data.updatedDate ?? '';
}

export async function publishedArticles() {
  const articles = await getCollection('articles', (entry) => entry.data.published);
  articles.forEach(({ id }) => slug.parse(id));
  return articles.sort((a, b) =>
    Number(Boolean(b.data.publishDate)) - Number(Boolean(a.data.publishDate)) ||
    articleDate(b).localeCompare(articleDate(a)) || a.id.localeCompare(b.id));
}

export function relatedProjects(slugs: string[]) {
  return slugs.flatMap((id) => projects.find((project) => project.slug === id) ?? []);
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
});

export function readableDate(date: string) {
  return dateFormat.format(new Date(date));
}

export function readingTime(article: Article) {
  const words = article.body?.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)?.length ?? 0;
  return Math.max(1, Math.ceil(words / 220));
}

export function roleDates(role: CareerRole) {
  const end = role.current ? 'Present' : role.endYear;
  return end && end !== role.startYear ? `${role.startYear}–${end}` : String(role.startYear);
}

export function whatsNew(articles: Article[]) {
  const pinnedArticle = articles.find(({ id }) => id === pins.pinnedArticleSlug);
  const allProjects = [
    ...projects.map((project) => ({ kind: 'work' as const, project })),
    ...personalProjects.map((project) => ({ kind: 'personal-projects' as const, project })),
  ];
  const pinned = allProjects.find(({ kind, project }) =>
    kind === pins.pinnedProject?.kind && project.slug === pins.pinnedProject.slug);
  const featured = allProjects.filter(({ project }) => project.featured);
  const latest = (featured.length ? featured : allProjects).sort((a, b) =>
    (b.project.publishDate ?? '').localeCompare(a.project.publishDate ?? '') ||
    a.project.order - b.project.order || a.project.slug.localeCompare(b.project.slug))[0];
  return { article: pinnedArticle ?? articles[0], articlePinned: Boolean(pinnedArticle), project: pinned ?? latest };
}
