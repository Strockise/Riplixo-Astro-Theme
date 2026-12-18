/**
 * Writes a snapshot of the Strapi content (articles and customer stories) to `src/data/cms/*.json` and downloads its media to
 * `public/cms/`, so the site can build without a running Strapi server (`npm run sync`).
 *
 * Needs STRAPI_URL (and STRAPI_API_TOKEN if the Public role cannot read the collections).
 * The fetch mirrors `src/lib/strapi.ts`: published entries, same populate and order.
 */
import { mkdir, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STRAPI_URL = (process.env.STRAPI_URL ?? '').replace(/\/+$/, '');
const TOKEN = process.env.STRAPI_API_TOKEN ?? '';
const MEDIA_DIR = path.join(root, 'public', 'cms');
const DATA_DIR = path.join(root, 'src', 'data', 'cms');

if (!STRAPI_URL) {
  console.error('Set STRAPI_URL (e.g. in .env) to the Strapi server to snapshot.');
  process.exit(1);
}

const COLLECTIONS = {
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
};

const headers = TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {};

async function fetchAll(collection) {
  const { populate, sort } = COLLECTIONS[collection];
  const entries = [];
  for (let page = 1, pageCount = 1; page <= pageCount; page++) {
    const url = new URL(`/api/${collection}`, STRAPI_URL);
    for (const p of populate) {
      const [first, ...rest] = p.split('.');
      url.searchParams.set(`populate[${first}]` + rest.map((r) => `[populate][${r}]`).join(''), 'true');
    }
    sort.forEach((s, i) => url.searchParams.set(`sort[${i}]`, s));
    url.searchParams.set('pagination[page]', String(page));
    url.searchParams.set('pagination[pageSize]', '100');
    const response = await fetch(url, { headers });
    if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url}`);
    const body = await response.json();
    entries.push(...body.data);
    pageCount = body.meta.pagination.pageCount;
  }
  return entries;
}

const downloaded = new Map();
async function localize(url) {
  if (!url) return url;
  if (downloaded.has(url)) return downloaded.get(url);
  const absolute = url.startsWith('/') ? `${STRAPI_URL}${url}` : url;
  const name = decodeURIComponent(new URL(absolute).pathname.split('/').pop());
  const response = await fetch(absolute);
  if (!response.ok) throw new Error(`Media ${response.status} for ${absolute}`);
  await writeFile(path.join(MEDIA_DIR, name), Buffer.from(await response.arrayBuffer()));
  const local = `/cms/${name}`;
  downloaded.set(url, local);
  return local;
}

/**
 * Keeps only the media fields the site uses (the original file; the theme does not use Strapi's
 * resized formats), with the URL pointing at the local copy.
 */
async function media(image) {
  if (!image?.url) return null;
  return {
    url: await localize(image.url),
    alternativeText: image.alternativeText ?? null,
    caption: image.caption ?? null,
    width: image.width ?? null,
    height: image.height ?? null,
  };
}

const STRIP = ['id', 'createdAt', 'updatedAt', 'publishedAt', 'locale'];

await rm(MEDIA_DIR, { recursive: true, force: true });
await mkdir(MEDIA_DIR, { recursive: true });
await mkdir(DATA_DIR, { recursive: true });

for (const [collection, { media: mediaFields, blocks }] of Object.entries(COLLECTIONS)) {
  const entries = await fetchAll(collection);
  const snapshot = [];
  for (const entry of entries) {
    const copy = { ...entry };
    for (const key of STRIP) delete copy[key];
    for (const field of mediaFields) {
      copy[field] = Array.isArray(entry[field])
        ? (await Promise.all(entry[field].map(media))).filter(Boolean)
        : await media(entry[field]);
    }
    for (const field of blocks) {
      if (!entry[field]) continue;
      copy[field] = await Promise.all(
        entry[field].map(async (node) => (node.type === 'image' ? { ...node, image: await media(node.image) } : node)),
      );
    }
    if (entry.author) {
      const { name, role, bio } = entry.author;
      copy.author = { name, role: role ?? null, bio: bio ?? null, photo: await media(entry.author.photo) };
    }
    if (entry.stats) copy.stats = entry.stats.map(({ value, label }) => ({ value, label }));
    snapshot.push(copy);
  }
  await writeFile(path.join(DATA_DIR, `${collection}.json`), `${JSON.stringify(snapshot, null, 2)}\n`);
  console.log(`${collection}: ${snapshot.length} entries`);
}
console.log(`media: ${downloaded.size} files in public/cms/`);
