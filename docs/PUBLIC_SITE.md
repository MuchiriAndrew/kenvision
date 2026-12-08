# Public site and content

Native Nuxt routes: `/`, `/schedule`, `/schedule/:slug`, `/apply/:slug`, `/apply/confirmation`, `/corporate`, `/services`, `/about`, `/contact`, `/policies`, `/verify`, `/login`, `/set-password`. `/admin/*` redirects permanently to the CMS. The supplied Make export is preserved in `design-reference/kenvision-make`, outside the public build.

The Make v4 blue/red palette and Inter/Inter Tight typography are retained. Shared CSS is in `app/assets/css`, with self-hosted licensed fonts in `public/fonts`. Public page sections render from Content Pages → Sections; all 16 block types and four older block types are supported. Hide/reorder blocks in the CMS. Clients, testimonials and team sections read published records; empty sections are omitted. Use real approved staff images or initials, never stock portraits as staff.

Schedule query parameters `category`, `month`, `venue` and `q` survive reload/history. Intake detail and application URLs accept the intake slug. Dates, fees, registration deadline, capacity, courses and day-by-day plan come from CMS records.

## Seed and imagery

Run `node scripts/fetch-images.mjs`, then `pnpm --dir apps-cms seed`. The seed upserts courses by slug and intakes by code, uploads missing images by source URL and credit and fills native page sections when missing or when upgrading a prototype record. Existing native editorial sections, payment details and navigation are preserved. Running again does not duplicate records. Schedule examples are from Make and require client approval before launch.

`apps-cms/seed/images.json` records each source, credit and license. Eight stock photographs are reused across relevant slots, with one branded social composite. They illustrate subject areas rather than claiming to show Kenvision facilities or staff. Upload client photos in CMS to replace them. Image delivery uses Payload's generated thumb/card/hero renditions, WebP renditions, dimensions, alt text, focal points and native lazy loading through the Nuxt image provider.

The demo flag requires both `SEED_DEMO=true` and `DEPLOY_ENV=staging`. It creates an example student, account with a random password, enrollment, confirmed demo payment, resource and certificate. Use staff actions to send a setup link. Demo records and supplied schedule examples must not be mistaken for approved production data.

## Cache, preview and search

The public BFF caches CMS queries for five minutes. Configure matching `NUXT_REVALIDATE_SECRET` on both apps and `NUXT_REVALIDATE_URL` on CMS. Content/page/course/intake/media/global publishing, edits and deletion trigger the authenticated endpoint to invalidate the cache. Rendered HTML is not cached, avoiding shared preview or portal responses. Preview links query drafts with a server-side CMS header, bypass caching and send noindex. Preview tokens must be kept private.

Metadata comes from SEO fields, canonicals follow the route, and structured data includes Organization, Course/CourseInstance and FAQPage. The sitemap includes public content and published intakes, excluding authentication and private routes. Analytics is opt-in with `NUXT_PUBLIC_ANALYTICS_DOMAIN` and only loads in production. No analytics identifier is seeded.

## Validation

`pnpm typecheck`, `pnpm build`, `pnpm build:cms`, `pnpm check:server`.

With CMS on 3001 and the site on 3000, `node scripts/qa-public.mjs` uses installed Chrome through Playwright. It checks 11 routes at 320, 375, 414, 768, 1024 and 1440px for page status, overflow, image loading/origin/attributes and browser errors, plus filter reload, missing-page status and admin redirect. Results go in `docs/qa/public-routes.json`.

Release dependencies: confirmed payment instructions; approved dates/fees and legal copy; real team/client/testimonial records; real email delivery and live Turnstile; production deployment and manual device QA. Do not publish the policy draft as approved terms.
