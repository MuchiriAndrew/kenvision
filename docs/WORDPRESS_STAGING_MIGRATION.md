# Kenvision WordPress content migration

## Environments

- Staging website: https://staging.kenvisiontechniks.com
- Staging CMS: https://staging-cms.kenvisiontechniks.com/admin
- Production website: the existing WordPress site on `www.kenvisiontechniks.com` remains live. No production DNS cutover was made.

Staging runs a separate CMS and database, has search indexing disabled, and uses console-only email with online collections disabled. Do not use it to send customer email or collect real payments.

## Imported content and paths

WordPress content lives in the CMS as **Website → Imported WordPress content** (`LegacyContent`): 4,292 pages, posts, courses, events, downloads and topic pages, plus 352 redirects. 89 plugin demo and retired shop screens are kept unpublished.

Each record is structured content, not a copy of the old HTML:

- **Content**: rich text (headings, lists, tables, images, galleries, videos), cover image, files and topics.
- **Dates & booking**: start, end, fee, venue, offer badge and, where date, subject and fee agree, the matching intake for online application.
- **Address & SEO**: the original path, redirect target, search title and description.
- **Import record**: source ID, type and review notes.

The page type (article, course, event, download, page, topic) selects the layout. `bodyHtml` is generated from the rich text when a record is saved and must not be edited directly.

Every address in the old sitemaps resolves at its original path. The site also answers `/?p=ID`, `/?s=words`, old `wp-content/uploads` files including resized copies, feeds, date archives, paged archives and addresses without a trailing slash, and keeps tracking parameters such as `fbclid`. Pages that the new site has replaced (for example the old contact screen) redirect to the new one. Social links will reach these pages only after the production domain points to the new site.

## Editor workflow

1. Sign in to the staging CMS.
2. Open **Website → Imported WordPress content** and search by title or original path.
3. Edit the content, dates, fee or SEO fields, then save. Changes appear on the site within five minutes. Keep `Original path` stable when existing social links depend on it.
4. Open the staging website at that same path to preview the public rendering.
5. Use **Website → Original WordPress file URLs** to review imported images and other public assets.

## Backup and repeatability

The source database dump, content manifest, asset manifest, import reports, and source file archive are stored outside the web root under `/var/backups/kenvision/wordpress-source-20261217/` with root-only permissions. The 9,989,903,710-byte source archive passed SHA-256 and `gzip -t` checks. The original cPanel archive was restored outside `public_html`; its temporary protected URL, password file, and migration tokens were removed. The full source database dump is retained as a private backup; user accounts, password hashes, orders, and private submissions were not imported into the editorial CMS. 

The content pipeline has two steps, run from `apps-cms`:

1. `npx tsx src/build-wordpress.ts source.json manifest.json assets.json records.json` cleans and structures the export. It needs no database.
2. `npx tsx src/apply-wordpress.ts records.json report.json [--apply]` loads the result. It runs only against the staging database or a local `kenvision_wp_local` database, skips unchanged records, and leaves records alone that an editor has changed since the last run. Without `--apply` it only reports.

`src/regenerate-media.ts` creates missing image sizes. `src/import-wordpress.ts` is the first, HTML-based importer and is kept for reference; do not run it again, because it would replace the structured content. Loading production needs the same migrations and both steps, with the guard in `apply-wordpress.ts` deliberately extended first.

 Keep backups private and do not copy source hosting credentials or private customer files into staging.

## Acceptance and remaining work

Of 1,534 referenced public assets, 1,316 are now present in staging and 218 were absent from both the cPanel archive and the current public WordPress host. Those 218 remain recorded as missing in the private asset manifest; no substitute images or restricted files were published. Five previously missing guest download files were linked to their existing CMS records. All 23 available public download files returned HTTP 200/206 on ranged GET checks. Three of the 26 public download listings still have no available file.

Staging returned HTTP 200 for the homepage, a dated article, product, event, public download page, nested page, and CMS admin. The staging site sends `X-Robots-Tag: noindex, nofollow, noarchive`; the homepage and a legacy article both render a matching noindex meta tag. The public old WordPress homepage at `www.kenvisiontechniks.com` returned HTTP 200, and the apex redirects there. No production DNS cutover was made.

The new production CMS mailer uses authenticated shared-hosting SMTP from `no-reply@kenvisiontechniks.com`; an agreed test message was received. The old public WordPress site's own mail remains separate. Staging email is console-only, online collections are disabled, and the staging hostname is not yet allowed by the Turnstile widget. Add staging to that widget before testing protected forms. Forms, production end-to-end email, payments, restricted downloads, and old WordPress plugin behavior still need separate acceptance before the new site replaces production.

## Content rules

The build step removes layout tables, inline styling, pasted editor markup and repeated promotion lines, and turns typed bullets, numbers and bold lines into real lists and headings. Wording is not rewritten. The old site's "click here to book" directions are dropped because pages have their own booking or enquiry button. Courses and leaflets that the old shop listed several times appear once in lists, while every address still opens.

About 60 images hot-linked from other websites were not imported. These event fees disagree with the matching intake, so the pages use the enquiry form instead of online application until the correct fee is confirmed:

| Event | Event page | Intake |
| --- | --- | --- |
| CCTV, 14 December 2026 | KES 15,000 | KES 20,000 |
| Car alarm and GPS, 18 January 2027 | USD 480 | USD 400 |
| Emergency generator, 18 January 2027 | USD 1,100 | USD 1,300 |
| Engine diagnostics, 25 January 2027 | USD 390 / KES 38,000 | USD 790 |
