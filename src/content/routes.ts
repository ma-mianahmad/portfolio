import { areas, career, personalProjects, projects, publishedArticles } from './portfolio';
import type { Area, Article, CareerRole, ProfileTab, Project } from './portfolio';

export const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const sitePath = (path = '') => `${base}/${path}`;

export const shortcuts = [
  { title: 'MianOS', path: '', icon: 'computer' },
  { title: 'My Work', path: 'work/', icon: 'folder' },
  { title: 'Articles', path: 'articles/', icon: 'document', anchor: 'blog' },
  { title: 'Career', path: 'career/', icon: 'briefcase' },
  { title: 'Personal Projects', path: 'personal-projects/', icon: 'rocket' },
  { title: 'Contact', path: 'contact/', icon: 'mail', anchor: 'contact' },
] as const;

export const profileTabs = [
  { title: 'About me', path: 'about/' },
  { title: 'Education', path: 'education/' },
  { title: 'Contact', path: 'contact/' },
] as const;

interface PageMeta {
  path: string;
  title: string;
  description: string;
  icon: string;
  parent?: string;
  legacyPath?: string;
}

export type Route = PageMeta & (
  | { kind: 'work'; selected?: Area }
  | { kind: 'career'; selected?: CareerRole }
  | { kind: 'personal-projects' }
  | { kind: 'project'; project: Project; collection: 'work' | 'personal-projects' }
  | { kind: 'articles' }
  | { kind: 'article'; article: Article }
  | { kind: 'properties'; tab: ProfileTab }
  | { kind: 'missing' }
);

export const areaPath = (slug: string) => `work/areas/${slug}/`;
export const careerPath = (slug: string) => `career/${slug}/`;

export async function contentRoutes(): Promise<Route[]> {
  const articles = await publishedArticles();
  const routes: Route[] = [
    { path: 'work/', title: 'My Work', kind: 'work', icon: 'folder', description: 'Explore product ownership areas and selected work on the UpCloud customer platform.' },
    { path: 'articles/', title: 'Articles', kind: 'articles', icon: 'document', description: 'Writing by Mian Ahmad on product design and entrepreneurship.' },
    { path: 'career/', title: 'Career Explorer', kind: 'career', icon: 'briefcase', description: 'Explore roles in product management, customer experience, and entrepreneurship.' },
    { path: 'personal-projects/', title: 'Personal Projects', kind: 'personal-projects', icon: 'rocket', description: 'Independent projects by Mian Ahmad.' },
    { path: 'about/', title: 'About Mian Ahmad', kind: 'properties', tab: 'about', icon: 'identity', description: 'About Mian Ahmad, Product Manager at UpCloud.' },
    { path: 'education/', title: 'Education', kind: 'properties', tab: 'education', icon: 'identity', description: 'Education and qualifications.' },
    { path: 'contact/', title: 'Contact', kind: 'properties', tab: 'contact', icon: 'mail', description: 'Public contact and professional profile for Mian Ahmad.' },
  ];

  for (const selected of areas) routes.push({
    path: areaPath(selected.slug), title: selected.title, kind: 'work',
    icon: selected.icon, selected, description: selected.summary, parent: 'work/',
  });
  for (const selected of career) routes.push({
    path: careerPath(selected.slug), title: selected.title, kind: 'career',
    icon: 'briefcase', selected, description: selected.summary, parent: 'career/',
  });
  for (const article of articles) routes.push({
    path: `articles/${article.id}/`, title: article.data.title, icon: 'document',
    description: article.data.seoDescription ?? article.data.summary, kind: 'article', article,
    parent: 'articles/', legacyPath: article.data.legacyPath,
  });
  for (const [collection, entries] of [
    ['work', projects], ['personal-projects', personalProjects],
  ] as const) {
    for (const project of entries) routes.push({
      path: `${collection}/${project.slug}/`, title: project.title, icon: project.icon,
      description: project.summary, kind: 'project', project, collection,
      parent: `${collection}/`, legacyPath: project.legacyPath,
    });
  }

  const paths = routes.flatMap(({ path, legacyPath }) => legacyPath ? [path, legacyPath] : [path]);
  if (paths.length !== new Set(paths).size) throw new Error('Duplicate portfolio route or legacy URL.');
  return routes;
}
