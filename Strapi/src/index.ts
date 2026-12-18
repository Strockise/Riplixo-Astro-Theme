import fs from 'node:fs';
import path from 'node:path';
import type { Core } from '@strapi/strapi';
import { defineApp } from '@strapi/strapi';

/** Content types the Astro site reads. Published entries are public (read-only). */
const PUBLIC_READ = ['api::article.article', 'api::author.author', 'api::customer-story.customer-story'] as const;

const MIME: Record<string, string> = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

/**
 * Grants the Public role `find` and `findOne` on the site's content types, so the Astro build can
 * read published content without a token. Runs on every start and only adds what is missing.
 */
async function grantPublicRead(strapi: Core.Strapi) {
  const publicRole = await strapi.db.query('plugin::users-permissions.role').findOne({ where: { type: 'public' } });
  if (!publicRole) return;
  for (const uid of PUBLIC_READ) {
    for (const action of ['find', 'findOne']) {
      const name = `${uid}.${action}`;
      const existing = await strapi.db
        .query('plugin::users-permissions.permission')
        .findOne({ where: { action: name, role: publicRole.id } });
      if (!existing) {
        await strapi.db.query('plugin::users-permissions.permission').create({ data: { action: name, role: publicRole.id } });
        strapi.log.info(`[bootstrap] Public role can now ${action} ${uid}`);
      }
    }
  }
}

/**
 * Loads the theme's demo content from seed/ the first time the app starts with an empty database:
 * images go to the Media Library (with their alt text and caption), then authors, articles and
 * customer stories are created and published. It runs once: a flag in the core store keeps it
 * from coming back after you delete the demo entries. Set SEED_DEMO_CONTENT=false to start empty.
 */
async function seedDemoContent(strapi: Core.Strapi) {
  if (process.env.SEED_DEMO_CONTENT === 'false') return;
  const store = strapi.store({ type: 'core', name: 'riplixo' });
  if (await store.get({ key: 'demoSeeded' })) return;

  for (const uid of PUBLIC_READ) {
    if ((await strapi.documents(uid).count({})) > 0) {
      await store.set({ key: 'demoSeeded', value: true });
      return;
    }
  }

  const seedDir = path.join(strapi.dirs.app.root, 'seed');
  const dataFile = path.join(seedDir, 'data.json');
  if (!fs.existsSync(dataFile)) return;
  const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  const meta: Record<string, { alt?: string; caption?: string | null }> = data.images ?? {};
  const uploaded = new Map<string, any>();

  /**
   * Uploads seed/images/<file> and returns the Media Library file. Each file is uploaded once per
   * alt text + caption, since the same photo can carry a different caption in two articles.
   */
  async function upload(file: string, fallbackAlt: string, override?: { alt?: string; caption?: string | null }) {
    const info = override ?? meta[file] ?? {};
    const key = `${file}|${info.alt ?? ''}|${info.caption ?? ''}`;
    if (uploaded.has(key)) return uploaded.get(key);
    const filepath = path.join(seedDir, 'images', file);
    const [result] = await strapi
      .plugin('upload')
      .service('upload')
      .upload({
        data: {
          fileInfo: {
            name: file,
            alternativeText: info.alt || fallbackAlt,
            caption: info.caption ?? undefined,
          },
        },
        files: {
          filepath,
          originalFilename: file,
          mimetype: MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream',
          size: fs.statSync(filepath).size,
        },
      });
    uploaded.set(key, result);
    return result;
  }

  const id = async (file: string | null | undefined, alt: string) => (file ? (await upload(file, alt)).id : null);

  /** Rich text image nodes reference a seed file; replace it with the uploaded media object. */
  async function blocks(nodes: any[] | null | undefined, alt: string) {
    if (!nodes) return null;
    return Promise.all(
      nodes.map(async (node) => {
        if (node.type !== 'image' || !node.file) return node;
        const file = await upload(node.file, alt, { alt: node.alt, caption: node.caption });
        const { file: _file, alt: _alt, caption: _caption, ...rest } = node;
        return { ...rest, image: file };
      }),
    );
  }

  strapi.log.info('[seed] Loading Riplixo demo content…');

  const authors = new Map<string, string>();
  for (const author of data.authors ?? []) {
    const doc = await strapi.documents('api::author.author').create({
      data: { name: author.name, role: author.role, bio: author.bio, photo: await id(author.photo, author.name) },
    });
    authors.set(author.name, doc.documentId);
  }

  for (const article of data.articles ?? []) {
    await strapi.documents('api::article.article').create({
      status: 'published',
      data: {
        ...article,
        author: authors.get(article.author) ?? null,
        mainImage: await id(article.mainImage, article.title),
        body: await blocks(article.body, article.title),
      },
    });
  }

  for (const story of data['customer-stories'] ?? []) {
    await strapi.documents('api::customer-story.customer-story').create({
      status: 'published',
      data: {
        ...story,
        mainImage: await id(story.mainImage, story.companyName),
        body: await blocks(story.body, story.companyName),
      },
    });
  }

  strapi.log.info(
    `[seed] ${authors.size} authors, ${(data.articles ?? []).length} articles, ${(data['customer-stories'] ?? []).length} customer stories, ${uploaded.size} images`,
  );
  await store.set({ key: 'demoSeeded', value: true });
}

export default defineApp({
  register() {},

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    await grantPublicRead(strapi);
    try {
      await seedDemoContent(strapi);
    } catch (error) {
      strapi.log.error(`[seed] Demo content failed: ${(error as Error).message}`);
    }
  },
});
