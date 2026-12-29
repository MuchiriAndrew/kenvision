# Kenvision CMS: developer guide

For developers. Staff should use the [CMS guide](handover/CMS_GUIDE.md).

Updated 29 December 2026, for the redesigned CMS.

The approved staging stack is now production. Its public addresses are `https://kenvisiontechniks.com` and `https://cms.kenvisiontechniks.com/admin`; the old staging addresses redirect there. The active server directory is still `/var/www/kenvision-staging`, with database `kenvision_staging` and the same Compose service names. Both images use tag `20261229-live`. SMTP is enabled and public search indexing is allowed. The older `/var/www/kenvision` app containers are retained but do not serve these live addresses. See [deployment notes](../deploy/CLIENT_SERVER.md) before changing a release.

## What it is

The CMS is **Payload 3.90** running inside **Next.js 16**, with **PostgreSQL**. It lives in `apps-cms/`. The website is a separate **Nuxt 4** app in the project root and reads from the CMS over HTTP.

Payload still provides the database layer, sign-in, sessions, permissions, uploads and API. The redesign replaced most of what staff see:

| Part | Whose |
| --- | --- |
| Collections, database, sign-in, access control, uploads, REST API | Payload |
| Menu, dashboard, lists, reports, notifications, settings, staff access, change history, profile | Our screens in `src/components/admin/` |
| Record forms | Payload's form and fields, with our heading, Save button, error list and side column |

So a field added to a collection appears in its form without any screen work.

## Where things are

Paths are inside `apps-cms/src/`.

| Path | What it holds |
| --- | --- |
| `payload.config.ts` | Puts everything together and registers the custom screens |
| `collections/` | One file for each kind of record: fields, who may do what, hooks, endpoints |
| `globals/SiteSettings.ts` | Website settings |
| `access/roles.ts` | Roles, sections and the access helpers |
| `lib/` | The rules. Nothing here draws a screen |
| `components/admin/` | The screens. `list/specs.ts` sets each list's columns, search and filters |
| `components/admin/frame/menu.ts` | The left menu |
| `migrations/` | Every change to the database |
| `app/(payload)/custom.scss` | The design's colours, fonts and spacing |

The rules most often needed:

| File in `lib/` | Rules |
| --- | --- |
| `admissions.ts` | Giving a place, opening a student account, invitations |
| `payments.ts` | Submit, confirm, reject and reopen a payment |
| `tumizi.ts` | Online M-Pesa through Tumizi |
| `intakes.ts` | Intake status, places left, opening, closing, copying |
| `attendance.ts`, `certificates.ts` | Marks, certificate PDFs and codes |
| `archive.ts`, `bin.ts` | Archiving, and what may be deleted |
| `history.ts` | The change history |
| `attention.ts`, `waiting.ts`, `notify.ts` | The dashboard list, menu counts and notifications |
| `files.ts` | Who may use a private file |
| `staff.ts` | Invitations, removing staff, own profile |
| `fields.ts`, `checks.ts`, `words.ts` | Shared fields, checks beside the main buttons, messages |

## What happens to a booking

1. The website posts the application to its own server, which checks Turnstile and forwards it with `CMS_FORM_SECRET`. The CMS refuses forms without that secret.
2. The student pays. Tumizi notifies `/api/tumizi/webhook`. The CMS checks the signature, then asks Tumizi again before trusting it. See [Tumizi collections](TUMIZI_COLLECTIONS.md).
3. An exact match runs `confirmOnline`. Anything else becomes a payment for staff, who run `confirmPayment`.
4. Both confirm the payment, enrol everyone on the booking, open their accounts and send the invitations. The database part runs in one transaction with the rows locked, so two people cannot confirm twice.
5. If the class is full, the payment is still confirmed and the place is not.
6. `rejectPayment` does the reverse. It finds places by application, so a payment recorded by staff with no application cannot find a place that has since moved to another class.

## Who can do what

Access goes by **section**, not role. A role only sets the starting ticks. Sections saved on the person win.

| Role | Starting sections |
| --- | --- |
| `super-admin` | All, plus cash, settings, staff access and history |
| `registrar` | applications, enquiries, courses, students, certificates, announcements, resources |
| `finance` | applications, payments, reports |
| `editor` | enquiries, website |
| `custom` | Whatever is ticked |
| `student` | Their own records in the website portal. No CMS |

Use `can(user, 'payments')`, `hasSection(...)`, `isSuper(user)` and `superOnly`. Do not compare `user.role`. `removedAt` marks someone who has left: the account stays, so old records keep their name, but it can do nothing.

## Rules to keep when changing it

- **Enforce every rule on the server.** Hiding a button is not a rule.
- **Put checks that need other fields or the database in the field's `validate`**, using `also(...)` from `lib/fields.ts`. The message then shows on the right field.
- **Do not use `instanceof` on Payload's errors.** The production build holds two copies of Payload.
- **Never write a payment's or enrolment's status directly.** Use the functions in `lib/`, or places, emails and history go out of step.
- **Never add KES and USD together.**
- **Write dates with `lib/dates.ts`.** Days are Nairobi days.
- **Private files go in Files, never Media.** Media is public.
- **`change-history` is only written by `record`.** It has no route to edit or delete.
- Archived records stay in the database. Add `live` to any query that should leave them out.

## Changing the database

The schema changes **only through migrations**. `push` is off, in development too, because it conflicted with the migrations.

```sh
cd apps-cms
pnpm payload migrate:create name_of_change   # after editing a collection
pnpm payload migrate                         # apply
pnpm generate:types
pnpm generate:importmap                      # after adding a custom component
```

Read the generated file before running it. It must not drop or rename a column that holds data.

## Running it locally

```sh
createdb kenvision_dev
cd apps-cms
cp .env.example .env          # set DATABASE_URL and PAYLOAD_SECRET
pnpm install
pnpm payload migrate
pnpm seed                     # pages, courses and intakes to work with
pnpm dev -p 3001
```

Open `http://localhost:3001/admin`. The first account you create is a super admin. Then run `pnpm install && pnpm dev` in the project root for the website on port 3000.

> **A local database made before 23 December may have been built by schema push.** The migrations cannot be run over it safely. Use a new database, or back it up and follow `apps-cms/src/migrations/README.md`.

With no email settings, emails are written to the log and not sent.

## Tests

Use an empty database that you can throw away. The name must contain `acceptance`. Never point these at a real one.

```sh
createdb kv_acceptance
export DATABASE_URL=postgres://USER:PASSWORD@127.0.0.1:5432/kv_acceptance
export TEST_DATABASE_URL=$DATABASE_URL PAYLOAD_SECRET=test EMAIL_TRANSPORT=console
cd apps-cms
pnpm payload migrate
pnpm test:int
```

| Command | Checks |
| --- | --- |
| `pnpm test:int` | Money, places, permissions, archive, history, dates |
| `pnpm check:admissions` | Bookings from start to finish. Needs a fresh database |
| `pnpm check:email-forms` | Website forms and emails. Needs a fresh database |
| `pnpm exec tsc --noEmit` | Types |
| `pnpm build` | The production build |

In the project root: `pnpm typecheck`, `pnpm build` and `pnpm check:server`.

## Releasing

**Release the CMS and the website together.** The website reads fields that only the matching CMS has. The images take about 20 minutes to build.

1. Back up the database, the settings and `release.env`. Check that the backup restores.
2. Copy the source to the build folder on the server and build both images with `deploy/Dockerfile.cms` and `deploy/Dockerfile.site`.
3. Put the new image names in `release.env`.
4. Run the migrations, then start both:

```sh
cd /var/www/kenvision-staging
C="docker compose --env-file release.env -f deploy/staging-compose.yml"
$C run --rm -T --no-deps stage-cms pnpm payload migrate
$C up -d --wait
```

5. Sign in, open a record of each kind, and check the website.

To go back, restore the previous `release.env` and run `up` again. If migrations ran, the database must go back too, **which loses everything entered since the backup**. What is running now, and the latest backup, are in `deploy/CLIENT_SERVER.md`. Going live is in [GO_LIVE.md](GO_LIVE.md).

## Settings on the server

These are in files only root can read. Never copy the values into the project.

| Setting | For |
| --- | --- |
| `DATABASE_URL`, `PAYLOAD_SECRET` | Database and sign-in |
| `SITE_URL`, `CMS_URL` | Links in emails, and which sites may call the CMS |
| `CMS_FORM_SECRET` | Must match the website's. Protects the public forms |
| `NUXT_REVALIDATE_URL`, `NUXT_REVALIDATE_SECRET` | Refreshes the website after a save. Without them, changes take up to five minutes |
| `EMAIL_TRANSPORT`, `SMTP_*`, `EMAIL_FROM` | Email. See [Email setup](EMAIL_SETUP.md) |
| `TUMIZI_*` | Online payments |

Uploads are in two folders that must be backed up with the database: `media` (public) and `private-files`.
