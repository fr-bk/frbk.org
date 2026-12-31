import type { APIRoute } from "astro";
import { sanityClient } from "sanity:client";

type Page = { _type: "side" | "nyhet"; slug: string; _updatedAt: string };
const reserved = new Set([
  "studio", "statistikk", "personvern", "nyheter", "api", "lag.json",
  "llms.txt", "robots.txt", "sitemap-index.xml", "sitemap-0.xml", "sitemap-innhald.xml",
]);

export const GET: APIRoute = async ({ site }) => {
  // Bruk alltid publisert innhald, også når Studio viser utkast.
  const pages = await sanityClient.fetch<Page[]>(
    `*[_type in ["side", "nyhet"] && defined(slug.current)] | order(_updatedAt desc) {
      _type, _updatedAt, "slug": slug.current
    }`,
    {},
    { perspective: "published", stega: false, useCdn: false }
  );

  const urls = new Map<string, string>();
  for (const { _type, slug, _updatedAt } of pages) {
    if (!slug?.trim() || /^\.{1,2}$|[\/\\?#]/.test(slug)) continue;
    if (_type === "side" && reserved.has(slug)) continue;
    const prefix = _type === "nyhet" ? "/nyheter/" : "/";
    const url = new URL(prefix + encodeURIComponent(slug) + "/", site).href;
    if (!urls.has(url)) urls.set(url, _updatedAt);
  }

  const entries = Array.from(urls, ([url, date]) =>
    `  <url><loc>${url}</loc><lastmod>${new Date(date).toISOString()}</lastmod></url>`
  );
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join("\n")}
</urlset>`,
    { headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=300",
    } }
  );
};
