# Kenvision Techniks

Nuxt 4 frontend with a Payload 3 CMS app in `apps-cms/`. The public site and student portal render natively in Nuxt. The supplied Make export is preserved under `design-reference/make-v4-original/`. Its 12 original assets, including both logos and the hero video, are imported into Payload from `apps-cms/seed/make-assets/`.

## Run locally

Install the frontend dependencies from the project root:

```sh
pnpm install
pnpm dev
```

The Nuxt site runs at `http://localhost:3000`. Start the CMS with PostgreSQL using Docker Compose:

```sh
cp apps-cms/.env.example apps-cms/.env
# Set a private PAYLOAD_SECRET in apps-cms/.env.
docker compose -f apps-cms/docker-compose.yml up
```

Payload Admin runs at `http://localhost:3001/admin`; the default Nuxt CMS URL is `http://localhost:3001`. This local workspace has an initial administrator; its one-time credentials are in the git-ignored `apps-cms/.initial-admin-credentials` file. Change the password after the first sign-in, then remove that file. To run the CMS without Docker, start PostgreSQL, set `DATABASE_URL` to your local database connection string, then run `pnpm install`, `pnpm dev -- -p 3001`, and `pnpm seed` from `apps-cms/`.

## Screens

The public pages and student portal now render natively in Nuxt. The original Make export is preserved in `design-reference/kenvision-make` and is not served. Content Pages supplies public page blocks; Courses and Intakes drive the schedule and application pages. Legacy static URLs redirect to native routes.

## Editorial model

Use **Content Pages** for page titles, SEO, hero content, reusable sections, and editable text slots on the original Make screens. The Home record also has structured homepage lists and steps. Update **Site Settings** for brand, navigation, contact information, and footer copy. Courses and Intakes control the public schedule, fees, and intake detail pages. Public application and contact forms save reviewable records in Payload.

Payload collections include:

- `Content Pages`: hero, SEO fields, reusable text, image/text, card-grid, and call-to-action sections.
- `Courses` and `Intakes`: catalogue, fees, delivery modes, dates, venues, registration windows, and status.
- `Media` and `Site Settings`: uploads, brand assets, navigation, contact details, footer copy, and default SEO.
- `Students`, `Enrollments`, `Course Resources`, `Announcements`, `Applications`, `Payments`, `Certificates`, and `Enquiries`: records used by the student and staff portal workflows. Public applications and enquiries are saved for review; payment remains pending until staff confirm it.

The local Payload Postgres adapter uses automatic schema push only in development mode. Create and commit a Payload migration before applying schema changes to production.

## Staff back office

The CMS admissions workflow and role controls are described in [docs/CMS_OPERATIONS.md](docs/CMS_OPERATIONS.md). Workstream A adds the structured content builder, private course files, payment confirmation, and student access controls. Workstream B provides the branded dashboard, grouped navigation, status cells, and inline staff actions. The remaining public site, content, and deployment work is tracked in `GO_LIVE_PLAN.md`.


Workstreams C/D add native forms, transactional email hooks, student authentication and all seven portal pages. Login, application/confirmation, verification and portal routes now use Nuxt; old static URLs redirect to them. See the operations guide for secrets, Resend setup and acceptance commands. Browser QA and real email delivery remain release gates.


Workstreams E/F now render the public site natively from CMS blocks. The preserved Make export is in `design-reference/`, outside public delivery. See [docs/PUBLIC_SITE.md](docs/PUBLIC_SITE.md) for image sourcing, idempotent seeding, cache refresh, draft preview, search metadata and validation commands.

## Tumizi collections

See [the production collections runbook](docs/TUMIZI_COLLECTIONS.md) for the Kenvision organisation, app, default wallet, 1% business-paid collection fee, STK/Paybill flow, security checks and remaining activation requirements. The legacy WordPress site continues to serve the public domain during the temporary DNS rollback.
