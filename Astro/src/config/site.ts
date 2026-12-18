/**
 * Site-wide settings: name, default SEO text and social image.
 */
export const site = {
  name: 'Riplixo',
  /** Appended to page titles: "About - Riplixo". The home page uses `homeTitle`. */
  titleSuffix: 'Riplixo',
  homeTitle: 'Riplixo - Fintech Astro Theme',
  description:
    'Riplixo is the operating account for growing businesses: treasury yield, automated bills and smart cards on one real-time ledger. Open an account in minutes.',
  /** Default social share image (site path or absolute URL). */
  ogImage: '/images/riplixo-open-graph-image-1200x630.png',
  lang: 'en',
};

/**
 * Interaction ids of the original design. The interaction runtime (public/js/site.js) reads the
 * page id from <html data-wf-page> to run that page's animations, and the header's instance id
 * from its `data-wf-target` attributes (mobile menu). Keep them when you edit a page.
 */
export const pages = {
  home: { pageId: '6b0467d3e0f9ad3ab2833d83', headerId: '2a221520-0315-eb44-cffc-74d1373844dc' },
  about: { pageId: '6b054ee25814dcaf21337a7e', headerId: '613787ed-a242-b499-d1f0-3fba17744076' },
  billPay: { pageId: '6b04e107afc20c32e774fd27', headerId: '3bff5815-40bd-a05d-d2ca-b8c659327420' },
  contact: { pageId: '6b055933b90e4c55e2f8ae76', headerId: '88a1e4e4-bc10-5d2c-4d5c-0007ad12e80e' },
  customers: { pageId: '6b055188780ae3c53417f9f7', headerId: '88a1e4e4-bc10-5d2c-4d5c-0007ad12e80e' },
  customerStory: { pageId: '6b0551f69d416b0e863cba15', headerId: '01805727-3518-185e-60d6-356919000dc9' },
  newsroom: { pageId: '6b0556b7f1d35c54fba73b14', headerId: '88a1e4e4-bc10-5d2c-4d5c-0007ad12e80e' },
  article: { pageId: '6b05564894eff1ca56a1dfa2', headerId: '8a5db34a-b544-7817-065e-436bd5b32c0e' },
  partners: { pageId: '6b055932b90e4c55e2f8ae12', headerId: '88a1e4e4-bc10-5d2c-4d5c-0007ad12e80e' },
  pricing: { pageId: '6b054ee2420f9466ae7166e5', headerId: '88a1e4e4-bc10-5d2c-4d5c-0007ad12e80e' },
  privacy: { pageId: '6b05702a03e0d851b4aa5a19', headerId: '997394c0-ff74-bb54-7b5b-95c34ca401cf' },
  smallBusiness: { pageId: '6b04e04ec7ca1b1afdc9ce1d', headerId: '613787ed-a242-b499-d1f0-3fba17744076' },
  smartCards: { pageId: '6b054deb155d0ba963c41d62', headerId: '88a1e4e4-bc10-5d2c-4d5c-0007ad12e80e' },
  treasury: { pageId: '6b04e10560f9c1f603b6a32b', headerId: '88a1e4e4-bc10-5d2c-4d5c-0007ad12e80e' },
  login: { pageId: '6b055cfcff34365191acc8b3', headerId: '' },
  signup: { pageId: '6b055f0407887412646ff6ae', headerId: '' },
  forgotPassword: { pageId: '6b055f052d31141fe7602f6f', headerId: '' },
  notFound: { pageId: '6b0472936fac3bff2ce21d7c', headerId: '2e2eec2b-d889-3ae0-55fd-180c1d6bf4cc' },
} as const;

export type PageKey = keyof typeof pages;

/** True when `href` is the page being rendered (menu and footer current-page state). */
export function isCurrent(pathname: string, href: string): boolean {
  const clean = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p);
  return clean(pathname) === clean(href);
}
