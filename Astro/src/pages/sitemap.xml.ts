import type { APIRoute } from 'astro';
import { articleUrl, getArticles, getCustomerStories, storyUrl } from '../lib/strapi';

/** Indexable static pages (log in / sign up / password reset are left out on purpose). */
const STATIC_PAGES = [
  '/',
  '/treasury',
  '/bill-pay',
  '/smart-cards',
  '/small-business',
  '/partners',
  '/customers',
  '/pricing',
  '/about',
  '/newsroom',
  '/contact',
  '/privacy',
];

export const GET: APIRoute = async ({ site }) => {
  const [articles, stories] = await Promise.all([getArticles(), getCustomerStories()]);
  const paths = [...STATIC_PAGES, ...articles.map(articleUrl), ...stories.map(storyUrl)];
  const base = site ?? new URL('http://localhost:4321');
  const urls = paths.map((p) => `  <url><loc>${new URL(p, base).href}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
