/**
 * Strapi data layer for the Article and Customer Story collections.
 *
 * - With `STRAPI_URL` set, every build reads published entries from the Strapi REST API.
 * - Without it, the build uses the snapshot in `src/data/cms/` (written by `npm run sync`),
 *   so the theme builds and deploys anywhere, even when no Strapi server is reachable.
 *
 * Articles are listed newest first (publish date); customer stories by their sort order,
 * as in the original design.
 */
import articleSnapshot from '../data/cms/articles.json';
import storySnapshot from '../data/cms/customer-stories.json';
import type { BlockNode } from './blocks';

export interface StrapiImageFormat {
  url: string;
  width: number;
  height: number;
}

export interface StrapiImage {
  url: string;
  alternativeText?: string | null;
  caption?: string | null;
  width?: number | null;
  height?: number | null;
  formats?: Partial<Record<'thumbnail' | 'small' | 'medium' | 'large', StrapiImageFormat>> | null;
}

interface Entry {
  documentId: string;
  slug: string;
}

export interface Author {
  name: string;
  role?: string | null;
  bio?: string | null;
  photo?: StrapiImage | null;
}

export type ArticleCategory = 'Company' | 'Product' | 'Guides';

export interface Article extends Entry {
  title: string;
  category: ArticleCategory;
  publishDate: string;
  readTime?: string | null;
  summary?: string | null;
  lede?: string | null;
  mainImage?: StrapiImage | null;
  author?: Author | null;
  body?: BlockNode[] | null;
  featured?: boolean | null;
}

export interface Stat {
  value: string;
  label?: string | null;
}

export interface CustomerStory extends Entry {
  title: string;
  companyName: string;
  cardTitle?: string | null;
  summary?: string | null;
  mainImage?: StrapiImage | null;
  industry?: string | null;
  industryDetail?: string | null;
  teamSize?: string | null;
  location?: string | null;
  headquarters?: string | null;
  customerSince?: string | null;
  highlightValue?: string | null;
  highlightLabel?: string | null;
  stats?: Stat[] | null;
  body?: BlockNode[] | null;
  sortOrder?: number | null;
}

const STRAPI_URL = (import.meta.env.STRAPI_URL ?? '').replace(/\/+$/, '');
const STRAPI_API_TOKEN = import.meta.env.STRAPI_API_TOKEN ?? '';
const PAGE_SIZE = 100;

/**
 * Per collection: what to populate (Strapi 5 populates nothing by default), the media and rich
 * text fields to normalise, and the sort order. Kept in sync with scripts/sync-strapi.mjs.
 */
export const COLLECTIONS = {
  articles: {
    populate: ['mainImage', 'author.photo'],
    media: ['mainImage'],
    blocks: ['body'],
    sort: ['publishDate:desc', 'id:desc'],
  },
  'customer-stories': {
    populate: ['mainImage', 'stats'],
    media: ['mainImage'],
    blocks: ['body'],
    sort: ['sortOrder:asc', 'id:asc'],
  },
} as const;
type Collection = keyof typeof COLLECTIONS;

/** `author.photo` -> populate[author][populate][photo]=true */
function populateParams(url: URL, paths: readonly string[]) {
  for (const p of paths) {
    const [first, ...rest] = p.split('.');
    const key = `populate[${first}]` + rest.map((r) => `[populate][${r}]`).join('');
    url.searchParams.set(key, 'true');
  }
}

/** Strapi's local upload provider returns site-relative URLs; make them absolute. */
function absoluteMedia(image: StrapiImage | null | undefined): StrapiImage | null {
  if (!image?.url) return null;
  const abs = (url: string) => (url.startsWith('/') ? `${STRAPI_URL}${url}` : url);
  const formats = image.formats
    ? Object.fromEntries(Object.entries(image.formats).map(([key, f]) => [key, f && { ...f, url: abs(f.url) }]))
    : null;
  return {
    url: abs(image.url),
    alternativeText: image.alternativeText,
    caption: image.caption,
    width: image.width,
    height: image.height,
    formats,
  };
}

function normalise(entry: Record<string, any>, collection: Collection) {
  const { media, blocks } = COLLECTIONS[collection];
  const copy: Record<string, any> = { ...entry };
  for (const field of media) copy[field] = absoluteMedia(copy[field]);
  for (const field of blocks) {
    copy[field] = (copy[field] as BlockNode[] | null)?.map((node) =>
      node.type === 'image' ? { ...node, image: absoluteMedia(node.image) ?? node.image } : node,
    );
  }
  if (copy.author) copy.author = { ...copy.author, photo: absoluteMedia(copy.author.photo) };
  return copy;
}

async function fetchCollection<T extends Entry>(collection: Collection): Promise<T[]> {
  const { populate, sort } = COLLECTIONS[collection];
  const entries: Record<string, any>[] = [];
  let page = 1;
  let pageCount = 1;
  do {
    const url = new URL(`/api/${collection}`, STRAPI_URL);
    populateParams(url, populate);
    sort.forEach((s, i) => url.searchParams.set(`sort[${i}]`, s));
    url.searchParams.set('pagination[page]', String(page));
    url.searchParams.set('pagination[pageSize]', String(PAGE_SIZE));
    const response = await fetch(url, {
      headers: STRAPI_API_TOKEN ? { Authorization: `Bearer ${STRAPI_API_TOKEN}` } : {},
    });
    if (!response.ok) {
      throw new Error(
        `Strapi request failed (${response.status} ${response.statusText}) for ${url.pathname}. Check STRAPI_URL and STRAPI_API_TOKEN.`,
      );
    }
    const body = (await response.json()) as { data: Record<string, any>[]; meta: { pagination: { pageCount: number } } };
    entries.push(...body.data);
    pageCount = body.meta.pagination.pageCount;
    page += 1;
  } while (page <= pageCount);

  return entries.map((entry) => normalise(entry, collection) as T);
}

const cache = new Map<string, Promise<unknown[]>>();

function load<T extends Entry>(collection: Collection, snapshot: unknown): Promise<T[]> {
  if (!cache.has(collection)) {
    cache.set(collection, STRAPI_URL ? fetchCollection<T>(collection) : Promise.resolve(snapshot as T[]));
  }
  return cache.get(collection) as Promise<T[]>;
}

/** All published articles, newest first. */
export const getArticles = () => load<Article>('articles', articleSnapshot);
/** All published customer stories, in their sort order. */
export const getCustomerStories = () => load<CustomerStory>('customer-stories', storySnapshot);

export const articleUrl = (article: Pick<Article, 'slug'>) => `/article/${article.slug}`;
export const storyUrl = (story: Pick<CustomerStory, 'slug'>) => `/customer-story/${story.slug}`;

/** The newsroom's featured article: the newest one marked "featured" (or the newest article). */
export async function getFeaturedArticle(): Promise<Article | undefined> {
  const articles = await getArticles();
  return articles.find((a) => a.featured) ?? articles[0];
}

/** "More from the newsroom": the newest articles other than this one and the featured article. */
export async function getRelatedArticles(current: Article, limit = 3): Promise<Article[]> {
  const featured = await getFeaturedArticle();
  return (await getArticles())
    .filter((a) => a.documentId !== current.documentId && a.documentId !== featured?.documentId)
    .slice(0, limit);
}

/** "Keep reading": the other customer stories, in their sort order. */
export async function getMoreStories(current: CustomerStory, limit = 3): Promise<CustomerStory[]> {
  return (await getCustomerStories()).filter((s) => s.documentId !== current.documentId).slice(0, limit);
}

/** "November 12, 2026", the date format of the original newsroom cards and articles. */
export function formatDate(date: string | null | undefined): string {
  if (!date) return '';
  return new Date(`${date.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
