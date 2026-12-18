# Riplixo: Strapi CMS

The content backend for the Riplixo Astro theme (Strapi 5, SQLite by default).

## Setup

Requires Node.js 22 or newer.

```sh
npm install
cp .env.example .env     # then replace every "tobemodified" value with a random secret
npm run develop          # admin panel: http://localhost:1337/admin
```

Generate secrets with `node -e "console.log(require('crypto').randomBytes(16).toString('base64'))"`
(`APP_KEYS` takes two or more, comma separated).

On first start, create your administrator in the admin panel. On every start the project gives the
Public role read-only access (`find`, `findOne`) to the content types below, so the Astro site can
read published content without a token (see `src/index.ts`).

## Content types

| Type | Used for | Fields |
| --- | --- | --- |
| **Article** (`/api/articles`) | Newsroom (featured article + filterable list), `/article/[slug]` | `title`, `slug` (from title), `category` (Company, Product or Guides), `publishDate`, `readTime` (e.g. "6 min read"), `summary` (card text), `lede` (intro under the article heading), `mainImage`, `author` (→ Author), `body` (rich text), `featured` (shown at the top of the newsroom) |
| **Customer Story** (`/api/customer-stories`) | Customers page, `/customer-story/[slug]` | `companyName`, `slug` (from company name), `title` (story heading), `cardTitle` (customers page card), `summary`, `mainImage`, `industry`, `industryDetail`, `teamSize`, `location`, `headquarters`, `customerSince`, `highlightValue` + `highlightLabel` (card figure), `stats` (up to 3 × `value` + `label`), `body` (rich text), `sortOrder` |
| **Author** (`/api/authors`) | Article byline and author box | `name`, `role`, `photo`, `bio`; one author has many articles |

Articles and customer stories use Draft & Publish: only published entries appear on the site.
Articles are listed newest first (by `publishDate`); customer stories by `sortOrder` (lowest first).
In rich text, an image's caption (set in the Media Library) is shown under it.

## Demo content

On the first start with an empty database, the demo content in `seed/` (6 articles, 6 customer
stories, 6 authors and their images) is loaded: images go to the Media Library with their alt text
and caption, then every entry is created and published. It runs once; it is skipped when any
collection already has entries. Set `SEED_DEMO_CONTENT=false` to start with an empty CMS.

## Strapi MCP server

The [Strapi MCP server](https://docs.strapi.io/cms/features/strapi-mcp-server) is enabled
(`mcp.enabled` in `config/server.ts`; turn it off with `MCP_ENABLED=false`). AI clients can list,
create, update, publish and unpublish articles and customer stories, manage authors, and browse
the Media Library, at `POST /mcp`.

1. In the admin panel, create an **Admin token** (Settings → Admin tokens) with the permissions the
   AI client should have (for example read/create/update/publish on Article and Customer Story).
2. Connect your client, e.g. Claude Code:

   ```sh
   claude mcp add strapi-mcp --transport http http://localhost:1337/mcp -H "Authorization: Bearer <ADMIN_TOKEN>"
   ```

The tools exposed follow the token's permissions: `list_article`, `get_article`, `create_article`,
`update_article`, `publish_article`, `unpublish_article`, `discard_article`, the same for
`customer-story`, `list/get/create/update_author`, plus `media_*` tools. The MCP server edits
content, not the content types themselves: change fields in the admin's Content-Type Builder
(in development) or in `src/api/*/content-types/*/schema.json`.

## Deploy

Any Node host works: Strapi Cloud, Railway, Render, a VPS. For production:

- set `NODE_ENV=production`, the secrets from `.env.example`, and `PUBLIC_URL` (the public URL of the server);
- use PostgreSQL or MySQL (`DATABASE_CLIENT` and the `DATABASE_*` variables) and a persistent upload
  provider (S3, Cloudinary…), since most hosts wipe the local disk on redeploy (Strapi Cloud
  provides both);
- `npm run build` then `npm run start`.

Then set `STRAPI_URL` in the Astro project, and add a webhook (Settings → Webhooks) to your site's
deploy hook so publishing an entry rebuilds the site.
