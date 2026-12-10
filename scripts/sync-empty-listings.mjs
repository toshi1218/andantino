// 中身が0件の一覧ページ（記事カテゴリ一覧・お知らせ）だけを noindex,follow にし、
// 1件以上あれば通常の index に戻す。generate-articles.mjs / generate-news.mjs の後、
// generate-sitemap.mjs の前に実行する（sitemap はこの結果を見て空ページを外す）。
//
// staging（全ページ noindex）中は何もしない。set-indexing.mjs live で全ページを
// index に戻したあと npm run build を実行すれば、空ページだけ再び noindex になる。
import { readFile, writeFile } from "node:fs/promises";
import { pages, liveRobots, emptyListingRobots, isEmptyListing, isStagingHeaders } from "./site-pages.mjs";

const root = new URL("../", import.meta.url);
const headers = await readFile(new URL("_headers", root), "utf8");

if (isStagingHeaders(headers)) {
  console.log("sync-empty-listings: staging mode — skipped.");
} else {
  const robotsPattern = /<meta\s+name=["']robots["']\s+content=["']([^"']*)["']\s*\/?\s*>/i;
  const changed = [];
  const empty = [];
  for (const page of pages) {
    const url = new URL(page.file, root);
    const html = await readFile(url, "utf8");
    const current = html.match(robotsPattern)?.[1];
    if (current === undefined) continue;
    let expected = current;
    if (isEmptyListing(html)) {
      expected = emptyListingRobots;
      empty.push(page.file);
    } else if (current === emptyListingRobots) {
      expected = liveRobots;
    }
    if (expected !== current) {
      await writeFile(url, html.replace(robotsPattern, `<meta name="robots" content="${expected}">`), "utf8");
      changed.push(`${page.file} → ${expected}`);
    }
  }
  console.log(
    `sync-empty-listings: ${empty.length} empty listing page(s) kept noindex${empty.length ? ` (${empty.join(", ")})` : ""}` +
      (changed.length ? `; updated: ${changed.join("; ")}` : "; no changes.")
  );
}
