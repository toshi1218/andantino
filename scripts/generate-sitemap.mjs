import { readFile, writeFile } from "node:fs/promises";
import { pages, siteUrl, lastmod, isEmptyListing, isStagingHeaders } from "./site-pages.mjs";

const root = new URL("../", import.meta.url);
const headers = await readFile(new URL("_headers", root), "utf8");
const isStaging = isStagingHeaders(headers);

// 本公開中は、中身が0件で noindex にしている一覧ページを sitemap に載せない
// （noindex のページを sitemap で送ると、Search Console で矛盾として警告される）。
const listed = [];
for (const page of pages) {
  const html = await readFile(new URL(page.file, root), "utf8");
  if (!isStaging && isEmptyListing(html)) continue;
  listed.push(page);
}

const entries = listed.map(({ path, priority }) => `  <url>
    <loc>${siteUrl}${path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${priority}</priority>
  </url>`).join("\n");

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;

await writeFile(new URL("../sitemap.xml", import.meta.url), xml, "utf8");
console.log(`Generated sitemap.xml with ${listed.length} URLs (${pages.length - listed.length} empty listing page(s) omitted).`);
