# SEO audit: the pages in portfolio/ today

- Made by Claude, checked by Junaid
- Date: 2026-11-28
- Scope: the 9 HTML pages that exist now in `portfolio/` (home, 2 case studies, 3 demo pages, 3 demo reports). The site is not live yet, so this is a source-code audit. No crawl, no Search Console, no traffic data exists, and none is claimed.
- Method: every page parsed with a local Python script (title, meta tags, headings, images, links, file sizes). Values below are quoted from the files as they stand on 2026-11-28.

Priority key: **High** = fix before launch. **Medium** = fix in the first week. **Low** = nice to have.

## Summary

| Check | Result |
|---|---|
| Title tags | 9 of 9 present. Home title does not name the studio or most services. |
| Meta descriptions | 4 present, all over 160 characters. 5 pages have none. |
| Heading order | 1 h1 on every page. Home and both case studies use paragraph labels where h2s belong; ops-system jumps h1 to h3. |
| Alt text | 12 of 12 images have descriptive alt text. Pass. |
| Internal links | No broken internal links. 3 report pages are dead ends with no link out. |
| Page weight | Home about 462 KB with images, Penguin about 258 KB. Largest single file 87 KB HTML. Pass (spec limit 1.5 MB). |
| Schema (JSON-LD) | None on any page. |
| Sitemap / robots.txt | Neither exists. |
| Open Graph / Twitter cards | None on any page. |
| Canonical URL | None on any page. |
| lang and viewport | `lang="en"` and a viewport tag on all 9 pages. Pass. |
| Favicon | On 3 top-level pages; missing on the 6 demo pages. |

## Findings

| # | Page | Issue (current value quoted) | Fix | Priority |
|---|---|---|---|---|
| 1 | All 9 pages | No `<link rel="canonical">`. GitHub Pages serves both `/` and `/index.html`, and the demo folders resolve with and without `index.html`. | Add an absolute canonical on every page, for example `https://junaidbahadikhail.github.io/` on home. Ready-made tags are in `head-snippets.html`. | High |
| 2 | All 9 pages | No Open Graph or Twitter tags. A link pasted into LinkedIn, WhatsApp or an Upwork message shows no image and a guessed title. | Add `og:title`, `og:description`, `og:url`, `og:type`, `og:image` (1200 x 630, about 100 KB) and `twitter:card="summary_large_image"`. | High |
| 3 | Site root | No `sitemap.xml` and no `robots.txt`. | Add `robots.txt` with `Sitemap: https://junaidbahadikhail.github.io/sitemap.xml`, and a sitemap listing every public page. Leave `SOURCES.md` and `img/raw/` out of the published folder. | High |
| 4 | All 9 pages | No structured data. | Add one `ProfessionalService` JSON-LD block on home (name, url, email, areaServed, address locality Islamabad), and `WebPage` or `Article` on case studies. No `aggregateRating` or `review`: there are none. Draft in `head-snippets.html`. | High |
| 5 | `index.html` | Title `Junaid Ahmed: ERP and data systems` (34 characters). The site is becoming Quillfield Studio with 7 services, but the title names one person and two services. | `Quillfield Studio: ERP, data and AI automation, remote from Pakistan` (about 65 characters). Keep "Junaid Ahmed" in the description and schema `founder`. | High |
| 6 | `work/power-bi-stock-movement/index.html`, `work/stock-ledger-tieout/index.html` | No meta description. These are the two pages most likely to rank for a real search (Power BI stock roll-forward, inventory to GL tie-out). | Add 140 to 158 character descriptions, for example: "A stock roll-forward modelled as a Power BI star schema: opening, receipts, issues and adjustments by warehouse, checked by a second build. Synthetic data." | High |
| 7 | `index.html` | Meta description 175 characters: "I rebuild the reporting and systems that distribution businesses outgrew. An offline ERP in production, stock ledger tie-outs, and reports where every figure names its source." Google usually cuts near 155 to 160. | Trim to about 155 and put the services first. See `head-snippets.html`. | Medium |
| 8 | `penguin.html`, `ops-system.html`, `work/follow-up-tracker-claude/index.html` | Meta descriptions run 174, 165 and 190 characters. | Trim each to 150 to 158 characters, keeping the first clause (what it is) intact. | Medium |
| 9 | `index.html` | Heading order. Section labels "Proof, with sources", "How I work" and "Contact" are `<p class="code"><span>` text, not headings. So the h3 steps "Read the books first" to "Hand over what runs" sit under the h2 "Penguin: an offline ERP for a wholesale floor" in the outline. Only 2 h2s exist on the page. | Turn each `p.code` label into an `<h2 class="code">` (same look, same CSS class). The work cards stay h3 under an h2 "Work". | Medium |
| 10 | `ops-system.html` | Heading jump: `h1 An approval gate for AI agents` is followed by `h3 Draft`, `h3 Review` ... `h3 Log` with no h2 between. The label above them, "The only way out", is a `<p class="code">`. | Make "The only way out", "From the self-test, 27 Nov 2026" and "My role" h2 elements. | Medium |
| 11 | `penguin.html` | Labels "Screens", "The numbers" and "My role" are `<p class="code">`, so those sections have no heading. | Same fix as 9 and 10: `<h2 class="code">`. | Medium |
| 12 | `work/follow-up-tracker-claude/report.html`, `work/power-bi-stock-movement/rollforward-report.html`, `work/stock-ledger-tieout/variance-report.html` | Zero `<a href>` links on each page. A visitor (or crawler) who lands on a report from search cannot reach the demo write-up or the studio. | Add a top line `<a href="index.html">How this was built</a> · <a href="../../">Quillfield Studio</a>` and the same in a footer. | Medium |
| 13 | 3 report pages | No meta description (titles are `Follow-up tracker: live report`, `Stock movement roll-forward: report`, `Where the drift came from: stock ledger to GL tie-out`). | Add short descriptions, or add `<meta name="robots" content="noindex, follow">` if the write-up page should be the one that ranks. Recommended: noindex the reports, index the write-ups. | Medium |
| 14 | 3 demo write-up pages | Back link text is `← Junaid Ahmed, portfolio` and the pages use their own inline CSS, not `assets/site.css`. No masthead nav, so no link to Penguin, ops-system or Contact. | When the pages move into `studio/work/<slug>/`, give them the shared masthead (Home, Services, Work, Contact) and rename the back link to the studio name. | Medium |
| 15 | 6 demo pages | No favicon `<link rel="icon">`. Browsers request `/favicon.ico` and get a 404. | Copy the inline SVG favicon line from `index.html` into each page, or add a real `favicon.ico` at the site root. | Low |
| 16 | `index.html` | Hero screenshot `img/penguin-00-dashboard.webp` (54 KB, 1440 x 900) is the largest above-the-fold element. It is correctly not lazy-loaded. | Add `fetchpriority="high"` to that one image to help Largest Contentful Paint. | Low |
| 17 | `index.html` | Largest image `img/followup.webp` is 128,346 bytes for a card thumbnail shown at about 340 px wide. `tieout.webp` is 94,546 bytes. | Export card thumbnails at 720 px wide (2x the shown size). Likely halves the home page weight. | Low |
| 18 | `index.html` | Live demo link `https://project-kv5ka.vercel.app/` has a random subdomain. Fine for users, but it carries no name and could change. | Rename the Vercel project to something readable (for example `topline-academy`) before launch, then update the link. | Low |
| 19 | `work/follow-up-tracker-claude/report.html` | The feed-failure table prints a raw local error: `FeedError: http://127.0.0.1:9/item/49531619.json: <urlopen error [WinError 10061] No connection could be ...`. This is the deliberate failure demo, but it shows a Windows error string and a local address. | Keep the row, but print a plain message ("Feed did not answer; 0 rows written; retried next run") and keep the raw error in the local log only. | Low |
| 20 | Every page | Alt text: all 12 `<img>` tags carry descriptive alt text, for example "Trial balance with account codes, account names, types, debits and credits ...". | No fix. Keep this standard on the new studio pages. | Pass |

## What is already good

- Every page has one h1, `lang="en"`, a viewport tag and a unique title.
- No web fonts, no trackers, no third-party scripts. The only script is `assets/ledger.js` (741 bytes).
- Images are WebP with width and height set, so there is no layout shift.
- All internal links resolve (checked: `penguin.html`, `ops-system.html`, the 3 demo folders and their report files).

## Not checked (and why)

- Real search rankings, impressions and click-through: the site is not live, so there is no Search Console data.
- Core Web Vitals in the field: needs a live URL and real visits.
- Backlinks: none expected before launch.
