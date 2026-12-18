import type { Plugin } from 'vite';

const DEFAULT_SITE_URL = 'https://kawaiipga.vercel.app';

/**
 * Resolve APP_URL into a canonical absolute origin.
 * Falls back to a sensible Vercel URL when unset or left as the .env.example placeholder.
 */
export function resolveSiteUrl(raw?: string): string {
  const candidate = (raw ?? '').trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(candidate)) return DEFAULT_SITE_URL;
  return candidate;
}

export function createSeoPlugin(siteUrl: string): Plugin {
  const origin = siteUrl.replace(/\/+$/, '');
  const today = new Date().toISOString().slice(0, 10);

  const robotsTxt = [
    'User-agent: *',
    'Allow: /',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n');

  const sitemapXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    '  <url>',
    `    <loc>${origin}/</loc>`,
    `    <lastmod>${today}</lastmod>`,
    '    <changefreq>weekly</changefreq>',
    '    <priority>1.0</priority>',
    '  </url>',
    '</urlset>',
    '',
  ].join('\n');

  const replaceTokens = (source: string): string => source.replaceAll('__SITE_URL__', origin);

  const serveSeoFiles = (
    req: { url?: string },
    res: {
      setHeader(name: string, value: string): void;
      end(body: string): void;
    },
    next: () => void,
  ): void => {
    const path = (req.url ?? '').split('?')[0];
    if (path === '/robots.txt') {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end(robotsTxt);
      return;
    }
    if (path === '/sitemap.xml') {
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.end(sitemapXml);
      return;
    }
    next();
  };

  return {
    name: 'kawaiipga-seo',
    // Replace URL tokens before Vite's own HTML env hook sees them.
    transformIndexHtml: { order: 'pre', handler: (html) => replaceTokens(html) },
    configureServer(server) {
      server.middlewares.use(serveSeoFiles);
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robotsTxt });
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml });
    },
  };
}
