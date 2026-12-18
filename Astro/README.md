# Riplixo: Fintech Astro Theme

A fintech and business banking theme for payment, card and treasury products, built with Astro 7.
Newsroom articles and customer stories come from a Strapi CMS (see [`../Strapi`](../Strapi/README.md)),
or from the bundled content snapshot when no CMS is connected.

## Pages

| Route | Page |
| --- | --- |
| `/` | Home |
| `/about` | About |
| `/smart-cards`, `/bill-pay`, `/treasury` | Product pages |
| `/small-business`, `/partners` | Solution pages (small business, accountants and advisors) |
| `/pricing` | Pricing |
| `/customers` | Customer stories (all stories) |
| `/customer-story/[slug]` | Customer story |
| `/newsroom` | Newsroom (featured article, category filter) |
| `/article/[slug]` | Article |
| `/contact` | Contact |
| `/login`, `/signup`, `/forgot-password` | Account pages |
| `/privacy` | Privacy policy |
| `/404` | Not found |

## Getting started

Requires Node.js 22 or newer.

```sh
npm install
npm run dev        # http://localhost:4321
npm run build      # static site in dist/
npm run preview
```

## Content (Strapi)

| Variable | Purpose |
| --- | --- |
| `STRAPI_URL` | Strapi server to read content from at build time. Empty: use the snapshot in `src/data/cms/`. |
| `STRAPI_API_TOKEN` | Read-only API token, only if the Strapi Public role cannot read the collections. |
| `SITE_URL` | Public URL for canonical links, social images and the sitemap (automatic on Vercel). |

Copy `.env.example` to `.env` and fill in what you need.

- **Live CMS:** set `STRAPI_URL`; every build fetches the published articles and customer stories.
- **Snapshot:** `npm run sync` (with `STRAPI_URL` set) saves the current Strapi content to
  `src/data/cms/*.json` and its images to `public/cms/`. Commit them and the site builds anywhere
  without a CMS.

How the content is used:

- **Newsroom:** the article marked *Featured* is shown at the top (the newest article if none is);
  all articles are listed newest first and can be filtered by category (Company, Product, Guides).
- **Article page:** "Related articles" shows the three newest other articles, leaving out the featured one.
- **Customers:** stories are listed by their *Sort order*; a story page shows three other stories.

To rebuild the site whenever content changes, add your host's deploy hook as a Strapi webhook
(Settings → Webhooks, events *entry.publish* / *entry.unpublish*).

## Project structure

```text
src/
  config/site.ts           Site name, SEO defaults, per-page interaction ids
  layouts/BaseLayout.astro <head>, header, footer, scripts
  components/
    Header.astro, Footer.astro
    cms/                   Article and customer story cards
    sections/<page>/       Page sections; newsroom/, customers/, article/ and customer-story/ hold the Strapi-driven ones
  lib/strapi.ts            Strapi client + snapshot fallback, related items, date format
  lib/blocks.ts            Strapi rich text (Blocks) to HTML
  pages/                   Routes, sitemap.xml, robots.txt
  scripts/forms.ts         Newsletter, contact and account form handling
  styles/                  Theme CSS (imported in the layout, built to /_astro/*.css)
public/
  images/, videos/, documents/, cms/   Static assets (documents/ holds the Lottie animations; cms/ the snapshot's images)
  js/site.js               Interaction runtime (navigation, scroll and hover animations, Lottie)
  js/main.js               Smooth scrolling, counters, home "day in the account" ticker
  js/vendor/               jQuery, GSAP, Lenis (local copies)
scripts/
  sync-strapi.mjs          `npm run sync`
  check-fingerprints.mjs   `npm run check:fingerprints` (after a build)
```

## Customising

- **Site name, SEO defaults:** `src/config/site.ts`.
- **Menu:** `src/components/Header.astro`. **Footer links and copy:** `src/components/Footer.astro`.
- **Page text and images:** the section components in `src/components/sections/`.
- **Colours, fonts, spacing:** CSS variables at the top of `src/styles/riplixo.css`.
- **Animations:** elements keep their `data-wf-target` / `data-wf-page` attributes, which the
  interaction runtime uses. Keep them when you edit or move a section.
- **Forms:** forms without an `action` show the success message (demo mode). Add an `action`
  URL (Formspree, Basin, your own endpoint…) to a `<form>` to post the fields there.

## Deploy

Vercel, Netlify, Cloudflare Pages or any static host: build command `npm run build`, output `dist/`.
On Vercel, set the project's **Root Directory** to `Astro` and add `STRAPI_URL` (and the token if
needed) as environment variables to build from the live CMS.
