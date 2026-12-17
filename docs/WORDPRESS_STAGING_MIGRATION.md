# Kenvision WordPress content migration

## Environments

- Staging website: https://staging.kenvisiontechniks.com
- Staging CMS: https://staging-cms.kenvisiontechniks.com/admin
- Production website: the existing WordPress site on `www.kenvisiontechniks.com` remains live. No production DNS cutover was made.

Staging runs a separate CMS and database, has search indexing disabled, and uses console-only email with online collections disabled. Do not use it to send customer email or collect real payments.

## Imported content and paths

WordPress database content is represented in the CMS as **Website → Imported WordPress content** (`LegacyContent`). Records preserve their source ID/type, original path, publication state, source timestamps, SEO fields, and sanitized body HTML. The route compatibility layer serves original paths and query-style WordPress permalinks on staging. Imported files are listed under **Website → Original WordPress file URLs** (`LegacyAsset`) and served from the staging media volume.

The import contains 4,604 editorial records: 4,585 published routes and 19 unpublished/draft records. It includes the source site's pages, posts, products, events, course/download listings, and other public content types selected by the migration manifest. Private/download-restricted source files are not made public. Old plugin-dependent checkout, contact, and login shortcodes are mapped to the current Kenvision enquiry, schedule, and student portal flows; this is content/path preservation, not a clone of every retired plugin behavior.

## Editor workflow

1. Sign in to the staging CMS.
2. Open **Website → Imported WordPress content** and search by title or original path.
3. Edit content and SEO fields, then save. Keep `Original path` stable when existing social links depend on it.
4. Open the staging website at that same path to preview the public rendering.
5. Use **Website → Original WordPress file URLs** to review imported images and other public assets.

## Backup and repeatability

The source database dump, content manifest, asset manifest, import reports, and source file archive are stored outside the web root under `/var/backups/kenvision/wordpress-source-20261217/` with root-only permissions. The 9,989,903,710-byte source archive passed SHA-256 and `gzip -t` checks. The original cPanel archive was restored outside `public_html`; its temporary protected URL, password file, and migration tokens were removed. The full source database dump is retained as a private backup; user accounts, password hashes, orders, and private submissions were not imported into the editorial CMS. The importer is `apps-cms/src/import-wordpress.ts`; it is guarded to the staging environment and supports repeatable imports that preserve existing CMS edits. Keep backups private and do not copy source hosting credentials or private customer files into staging.

## Acceptance and remaining work

Of 1,534 referenced public assets, 1,316 are now present in staging and 218 were absent from both the cPanel archive and the current public WordPress host. Those 218 remain recorded as missing in the private asset manifest; no substitute images or restricted files were published. Five previously missing guest download files were linked to their existing CMS records. All 23 available public download files returned HTTP 200/206 on ranged GET checks. Three of the 26 public download listings still have no available file.

Staging returned HTTP 200 for the homepage, a dated article, product, event, public download page, nested page, and CMS admin. Site image `kenvision-stage-site:20261217-wordpress-noindex` sends `X-Robots-Tag: noindex, nofollow, noarchive`; the homepage and a legacy article both render a matching noindex meta tag. The public old WordPress homepage at `www.kenvisiontechniks.com` returned HTTP 200, and the apex redirects there. No production DNS cutover was made.

The new production CMS mailer uses authenticated shared-hosting SMTP from `no-reply@kenvisiontechniks.com`; an agreed test message was received. The old public WordPress site's own mail remains separate. Staging email is console-only, online collections are disabled, and the staging hostname is not yet allowed by the Turnstile widget. Add staging to that widget before testing protected forms. Forms, production end-to-end email, payments, restricted downloads, and old WordPress plugin behavior still need separate acceptance before the new site replaces production.

## Content presentation review

The shared legacy renderer now controls body heading sizes, removes empty spacer markup, separates inline images from headings, provides section links for long pages, and uses horizontally scrollable tables. Course details and downloads use consistent panels. Download listings with attached files omit decorative source images so the actual file is easier to reach. The visible red staging strip is removed; noindex remains enabled.

Representative course, article, event and download pages were inspected in the browser, including a 390px mobile viewport. These checks cover the shared presentation; they are not an editorial approval of every historical date, fee or article. The previously documented missing source assets still need client replacements where relevant.
