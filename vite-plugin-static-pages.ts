import type { Plugin } from "vite";
import { SITE_URL, browserTitle, canonicalUrl, staticPages, type PageMeta } from "./src/lib/pageMeta";

// Crawlers and link previews don't run JavaScript, so each public page gets its
// own copy of index.html with its own tags. Vercel serves these files ahead of
// the catch-all rewrite in vercel.json; every other route still gets index.html.

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Replace exactly one match, and fail the build if index.html stops having it. */
const replaceOne = (html: string, pattern: RegExp, replacement: string) => {
  const count = [...html.matchAll(new RegExp(pattern.source, "g"))].length;
  if (count !== 1) throw new Error(`static-pages: expected one match for ${pattern} in index.html, found ${count}`);
  return html.replace(pattern, () => replacement);
};

const renderPage = (template: string, page: PageMeta) => {
  const title = escapeHtml(page.title);
  const description = escapeHtml(page.description);
  const url = canonicalUrl(page);
  const meta = (attr: "name" | "property", key: string, content: string): [RegExp, string] => [
    new RegExp(`<meta ${attr}="${key}" content="[^"]*" />`),
    `<meta ${attr}="${key}" content="${content}" />`,
  ];
  const replacements: [RegExp, string][] = [
    [/<title>[^<]*<\/title>/, `<title>${escapeHtml(browserTitle(page))}</title>\n    <link rel="canonical" href="${url}" />`],
    meta("name", "description", description),
    meta("property", "og:url", url),
    meta("property", "og:title", title),
    meta("property", "og:description", description),
    meta("name", "twitter:title", title),
    meta("name", "twitter:description", description),
  ];
  return replacements.reduce((html, [pattern, tag]) => replaceOne(html, pattern, tag), template);
};

const renderSitemap = () => {
  const urls = [`${SITE_URL}/`, ...staticPages.map(canonicalUrl)];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(url => `  <url><loc>${url}</loc></url>`),
    "</urlset>",
    "",
  ].join("\n");
};

export const staticPagesPlugin = (): Plugin => ({
  name: "static-pages",
  apply: "build",
  enforce: "post",
  generateBundle: {
    order: "post",
    handler(_options, bundle) {
      const index = bundle["index.html"];
      if (index?.type !== "asset") throw new Error("static-pages: index.html is missing from the build");
      const template = index.source.toString();
      for (const page of staticPages) {
        this.emitFile({ type: "asset", fileName: `${page.path.slice(1)}/index.html`, source: renderPage(template, page) });
      }
      this.emitFile({ type: "asset", fileName: "sitemap.xml", source: renderSitemap() });
    },
  },
});
