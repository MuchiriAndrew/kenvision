# Kenvision Techniks — Go-Live Plan

**Build day:** Thursday 3 December 2026
**Launch:** Friday 4 December 2026
**Stack:** Nuxt 4 (site and student portal) · Payload 3.90 on Next 16 (CMS and staff back office) · PostgreSQL · Resend · Docker on a VPS behind nginx

---

## 0. Read this first

### 0.1 Where we are today

| Area | State |
|---|---|
| Homepage | Built in Nuxt, reads `home` content, intakes and site settings from Payload |
| `/about`, `/contact`, `/corporate`, `/services` | Use a CMS `content-pages` entry if one exists; otherwise fall back to the static Make screen |
| Every other route (`/schedule`, `/intake`, `/apply`, `/payment`, `/verify`, `/login`, `/portal/*`, `/admin/*`) | `app/middleware/make-parity.global.ts` redirects to **static HTML** in `public/kenvision-make/`. No real data and no forms that work |
| Server API (`server/api/*`) | Sign-in, session check, applications, enquiries and portal data exist and work, but **no UI calls them** |
| Payload | 13 collections and a site-settings global. No admin styling, no migrations, no email adapter. Uploads go to local disk |
| Images | 19 of 29 screens use placeholder images |
| Git | **No commits yet** |

### 0.2 What is in scope for launch

1. Every public page and the whole student portal rebuilt as real Nuxt pages at production quality, matching the Figma Make v4 design.
2. All content, data and images come from Payload. Images are sourced from licensed stock and stored in the CMS Media library.
3. The Payload admin is styled like the earlier Kenvision CMS (`../kenvision-next`): custom dashboard, grouped navigation with icons, brand typography and colours.
4. Every form is wired up, and Resend email is integrated. The code is finished and only waits for `RESEND_API_KEY`.
5. Student portal with secure authentication.
6. **Online payments are deferred.** Applicants pay by M-Pesa to a number shown on the site. Staff confirm the payment in the CMS, and one action grants the student everything they need.

### 0.3 Decisions made in this plan (change them now if you disagree)

| # | Decision | Why |
|---|---|---|
| D1 | **The Make "Admin-\*" staff screens are not rebuilt.** Payload Admin is the staff back office, with a custom dashboard, a Payments queue and a "Confirm payment & grant access" action. `/admin` on the site redirects to `cms.<domain>/admin`. | You asked for the CMS to act as super admin. Building a second admin UI by tomorrow would duplicate Payload and double the work and risk. |
| D2 | Payments are **manual M-Pesa only**. The M-Pesa number and instructions live in Site Settings and can be edited. Applicants can submit their M-Pesa confirmation code after paying. | Deferred payments, but staff can still reconcile quickly. |
| D3 | Student accounts are **created by staff confirming a payment**, not by self sign-up. The student gets an email with a "set your password" link (single use, expires in 24 h). | Only paying students get portal access, and there is no public sign-up form to abuse. |
| D4 | Course resources and certificate PDFs go in **private upload collections** and are served only through an authorised Nuxt download route. | Files in the default Media collection are public URLs. Paid material must not be. |
| D5 | Hosting: **one VPS with Docker Compose** (Nuxt, Payload, Postgres) behind nginx and Let's Encrypt, using the same pattern as `../kenvision-next/deploy` and `docker-compose.prod.yml`. Media goes on a named Docker volume. | It's already proven on the other Kenvision site, and uploads persist on the volume. |
| D6 | Domains: `kenvisiontechniks.com` for the site and `cms.kenvisiontechniks.com` for Payload. | Separate origins keep admin cookies away from the public site. |
| D7 | Stock images come from **Unsplash and Pexels** (free for commercial use, no attribution required). Each one is recorded in a manifest with its source URL so it can be swapped for client photos later. | Licence-safe, and easy to replace with real photos. |

### 0.4 Things only the client can give us (chase them TODAY morning)

| Item | Needed by | Blocks |
|---|---|---|
| M-Pesa **Till / Paybill / phone number**, account name, and the account-reference rule | 12:00 today | Payment instructions on Apply, the confirmation page and emails |
| **Resend account**: API key, and access to DNS for the sending domain (SPF, DKIM, DMARC records) | 12:00 today | DNS verification can take hours. **Add the DNS records first thing.** |
| Domain DNS access (A records for the site and `cms.`) | 14:00 today | Deployment and SSL |
| VPS access (SSH) or the hosting choice | 14:00 today | Deployment |
| Final courses list, intake dates, fees, venues | 15:00 today | Seed data for the schedule and intake pages |
| Final copy sign-off: About, Policies, contact details, team names and photos | 18:00 today | Content entry. Placeholder copy goes live otherwise. |
| Logo files (SVG; dark and light versions) | 12:00 today | Header, footer, emails, CMS admin |
| Names and emails of staff who need CMS accounts, and their roles | Tomorrow 09:00 | Staff onboarding |

### 0.5 Honest risk statement

This is about **22–26 hours of focused engineering**. It fits only if the work runs in **three parallel tracks** (section 9), the client supplies 0.4 on time, and we stick to the **cut line** (section 10). If something slips, the cut line says what moves to the week after launch. Launch quality is not compromised.

---

## 1. Target architecture

```
                      ┌────────────── VPS (Docker Compose) ───────────────┐
 kenvisiontechniks.com│  nginx ──► nuxt:3000   (site + /portal + /api BFF) │
 cms.kenvision…       │  nginx ──► payload:3001 (Admin + REST API)         │
                      │            postgres:5432 (private network only)    │
                      │            volumes: pgdata, media, private-files   │
                      └────────────────────────────────────────────────────┘
                                          │
                                       Resend (transactional email)
```

- The **browser never talks to Payload directly** for portal data. Nuxt server routes (`server/api/*`) are a backend-for-frontend: they hold the session cookie, call Payload over the private Docker network (`PAYLOAD_INTERNAL_URL=http://payload:3001`), and return only the fields the page needs.
- Public images are served from `cms.<domain>/api/media/file/...`, or through Nuxt `/media/*` proxied by nginx. Private files only go through `/api/portal/files/:id`.
- Remove `public/kenvision-make/` from the production build. Move it to `design-reference/` (not served) so it stays available for pixel comparison.

---

## 2. Workstream A — CMS model ("super admin")

All paths are relative to `apps-cms/src/`.

### 2.1 Roles (`collections/Users.ts`, `access/roles.ts`)

| Role | Can do |
|---|---|
| `super-admin` (rename of `admin`) | Everything, including users and roles, site settings and deleting records |
| `registrar` | Applications, students, enrollments, intakes, courses, certificates, granting and revoking portal access |
| `finance` | Payments (confirm or reject), read applications and students |
| `editor` | Pages, courses, intakes (content fields), media, site settings except payment details |
| `student` | **No Payload admin access** (`access.admin: ({req}) => req.user?.role !== 'student'`). API reads limited to their own records. |

Changes:
- Add `fullName` and `phone` to Users. Set `useAsTitle: 'fullName'`.
- `auth` config: `tokenExpiration: 60*60*8`, `maxLoginAttempts: 5`, `lockTime: 15*60*1000`, `cookies: { secure: true, sameSite: 'Lax' }`, and `forgotPassword.generateEmailHTML` (a branded template, see 4.3).
- Field-level access: only `super-admin` can change `role` and `student`. Users can update their own `fullName`, `phone` and `password`.
- Password policy hook (`beforeValidate`): at least 10 characters, not equal to the email, and not in a short common-password list.

### 2.2 Collections: final shape

**Admin groups** (sidebar): *Overview · Admissions · Students · Training · Website · Settings*.

| Collection | Group | Changes |
|---|---|---|
| `applications` | Admissions | Add `reference` (auto, `KV-2612-0042`), `mpesaCode` (submitted by the applicant), `mpesaSubmittedAt`, `status` options `new → awaiting-payment → payment-submitted → confirmed → rejected/cancelled`, `student` (relationship, set on confirm), `confirmedBy` and `confirmedAt` (read-only). Remove `paymentMethod` from public input (always M-Pesa for now). Default list view filtered to `payment-submitted` first. |
| `payments` | Admissions | Add `application` relationship, `mpesaCode` (unique when set), `confirmedBy`. Status `pending / confirmed / rejected / refunded`. Only `finance`, `registrar` and `super-admin` can write. |
| `enquiries` | Admissions | Add `type`: `general / corporate-training / site-survey`, plus `organization`, `traineeCount`, `siteLocation`, `servicesWanted[]`. Status `new / in-progress / closed`. |
| `students` | Students | Add an **`access` group** (below), `user` (relationship back to Users, read-only), `organization`, `country`. |
| `enrollments` | Students | Add `source` (`application` / `staff` / `portal-booking`), `application` relationship. Status `pending-payment / confirmed / in-progress / completed / cancelled`. |
| `certificates` | Students | Point `certificateFile` at the private `files` collection. Add `verificationUrl` (virtual). Public verification returns only name, course, date and status. |
| `courses` | Training | Add `image` as required, `outcomes[]`, `category` as a select (the five disciplines), `featuredOnHome`. |
| `intakes` | Training | Add `slug` (from `code`). Status `draft / open / filling / full / closed`. Add `seatsTaken` (virtual: count of confirmed enrollments). |
| `course-resources` | Training | `file` points at private `files`. |
| `announcements` | Training | Add `audience` (`all` / specific intake / specific course). |
| `files` (**new**, upload) | Training | Private: `access.read` only for staff, and Nuxt reads it with a server API key. Stored in the `private-files` volume. Not publicly served (`upload.staticDir` outside `public`, and `disablePayloadAccessControl: false`). |
| `content-pages` | Website | Turn into a **block builder** (2.4). Enable drafts and versions with preview. |
| `media` | Website | Make `alt` required. Add `credit` and `sourceUrl` (for stock). `imageSizes`: `thumb 400`, `card 800`, `hero 1600`, `og 1200x630`, with `focalPoint: true`. |
| `testimonials`, `clients`, `team-members` (**new**) | Website | Small collections for homepage and About sections (quote, person, organisation, logo, photo, order). |
| `users` | Settings | As in 2.1. |

### 2.3 The student `access` group: the "give students what they need" control

On every Student record, in an "Access" tab:

| Field | Type | Effect |
|---|---|---|
| `portalAccess` | select `none / active / suspended` | `active` is required to sign in. `suspended` blocks sign-in immediately (checked on every session request). |
| `accessExpiresAt` | date (optional) | Portal access ends automatically after this date |
| `courses` | relationship hasMany | Unlocks resources for these courses |
| `extraResources` | relationship hasMany → `course-resources` | Gives one-off access to individual resources outside their courses |
| `canBookClasses` | checkbox (default true) | Shows or hides the portal "Book a class" page |
| `canDownloadCertificates` | checkbox (default true) | Lets the student download certificate PDFs. Can be withheld, e.g. if a balance is unpaid. |
| `balanceDue` | number (KES) | Shown on the portal Payments page, with M-Pesa instructions |
| `accessNotes` | textarea (staff-only) | Audit note |

Every change to `access` writes an `accessLog` array entry (who, when, what changed) through an `afterChange` hook.

### 2.4 The one-click flow: **Confirm payment & grant access**

A custom admin component (`components/admin/ConfirmPaymentButton.tsx`) on the Application edit view, shown when status is `awaiting-payment` or `payment-submitted`. It opens a small form: amount received, M-Pesa code (prefilled from the applicant), date. On submit it calls the Payload endpoint `POST /api/applications/:id/confirm` (custom `endpoints` on the collection, role `finance | registrar | super-admin`). In **one database transaction** (`req.transactionID`) it:

1. Finds or creates the **Student** by email (`fullName`, `phone`, `organization`, `country`, `studentNumber` = `KV-<year>-<seq>`).
2. Creates the **Payment** (`confirmed`, `mpesaCode`, amount, `confirmedBy = req.user`).
3. Creates the **Enrollment** for the intake (`confirmed`, `source: application`), and adds the intake's courses to `student.access.courses`.
4. Sets `student.access.portalAccess = active`.
5. Finds or creates the **User** (`role: student`, `student` link, random unusable password), then generates a **set-password token** (Payload's `forgotPassword` with `disableEmail: true` returns the token).
6. Sets the application to `confirmed`, `confirmedBy`, `confirmedAt`.
7. After commit, sends the **"Payment received — set up your student account"** email (4.3 #4) containing `https://<site>/set-password?token=…`.

It's idempotent: confirming twice never duplicates students, payments or users, because it checks `application.status` and `payments.mpesaCode`. There's a matching **Reject** action that sends the "We couldn't match your payment" email.

Group bookings (`traineeCount > 1`): the applicant becomes the contact. Staff add the named trainees from the Application view ("Add trainee" array → the same student, enrollment and user flow for each).

Other admin actions:
- On a Student: **Resend set-password email**, **Suspend / Reactivate portal**.
- On a Certificate: **Issue**, which generates `code`, attaches the PDF and emails the student.

### 2.5 Site Settings additions (`globals/SiteSettings.ts`)

- **Payment instructions group**: `mpesaType` (`till / paybill / phone`), `mpesaNumber`, `mpesaAccountName`, `accountReferenceHint` (e.g. "Use your application reference, e.g. KV-2612-0042"), `instructionsRichText`, `confirmationWindowHours` (default 24). Only `super-admin` and `finance` can edit.
- **Email settings group**: `fromName`, `fromEmail`, `staffNotificationEmails[]`, `replyTo`.
- `announcementBar` (text, link, enabled).
- Header and footer navigation arrays already exist. Add `footerColumns[]` and `legalLinks[]`.
- `defaultSeo` with `ogImage`.

### 2.6 Content-page blocks (one block per Make section type)

`hero` (eyebrow, title, lead, image, two CTAs, variant) · `stats` · `cardGrid` (manual cards or *courses by category*) · `steps` · `nextIntakes` (live, limit) · `disciplines` · `clientsStrip` (from `clients`) · `testimonials` · `split` (image + rich text) · `timeline` (About history) · `team` (from `team-members`) · `faq` · `policySections` (Policies page) · `formEmbed` (`contact / corporate / site-survey`) · `ctaBand`.

Every public page except schedule, intake, apply, verify, login and portal is one `content-pages` document, so editors can reorder, hide or edit every section.

### 2.7 CMS migrations and hygiene
- `payload migrate:create init` once the schema above is final. Commit the files in `src/migrations/`. Production runs `payload migrate` on container start. `push` stays dev-only (already the case).
- `cors` and `csrf` = `[SITE_URL, CMS_URL]`. Set `serverURL = CMS_URL`.
- Add `@payloadcms/plugin-seo` and `@payloadcms/plugin-redirects` (same setup as `../kenvision-next/src/payload.config.ts`).
- `pnpm generate:types`, and copy the used types into Nuxt `app/types/payload.ts`.

**Acceptance (A):** a registrar can take an application from `payment-submitted` to a student who can sign in, in under 30 seconds, with one button. A student account cannot open `/admin` or read another student's record through `cms.<domain>/api/*` (tested in 8.2).

---

## 3. Workstream B — CMS admin look and feel

Port from `../kenvision-next`:

| From | To | Adapt |
|---|---|---|
| `src/app/(payload)/custom.scss` (262 lines: Outfit font, grouped nav, SVG-mask nav icons, compact list views) | `apps-cms/src/app/(payload)/custom.scss` | Swap the brand to the Make v4 palette: `--kv-brand: #2F3C9A` (blue), `--kv-ink: #12163A`, accent `#E3262E`. Dark mode brand `#9AA3F0`. Add nav icons for the new collections (applications, payments, students, enrollments, intakes, files, announcements, testimonials, clients, team-members). |
| `src/components/admin/KenvisionDashboard.tsx` | `apps-cms/src/components/admin/KenvisionDashboard.tsx` | New tiles (below). Register it as `admin.components.views.dashboard`. |
| `admin.meta` | same | `titleSuffix: ' — Kenvision CMS'`, favicon, `icons`, OG image |

Also:
- `admin.components.graphics.Logo` and `Icon` use the Kenvision logo on the login screen and nav.
- `admin.components.beforeLogin`: one line, "Staff sign-in. Students sign in at kenvisiontechniks.com/login" with a link.

**Dashboard tiles** (the queries go through `req` so they respect the viewer's role, and tiles each role can't see are hidden):
- **Needs action:** payments submitted and waiting for confirmation (count and the newest five, each with a "Confirm" link) · new applications · new enquiries.
- **This month:** confirmed enrollments · revenue confirmed (KES) · certificates issued.
- **Next intakes:** the next five, with seats taken/limit and status chips.
- **Quick actions:** New intake · Post announcement · Record cash payment · Issue certificate · Edit homepage.

**List view defaults:** sensible `defaultColumns`, status chips via a cell component (`components/admin/StatusCell.tsx`), and `listSearchableFields` (name, email, reference, mpesaCode).

**Acceptance (B):** side-by-side with the `kenvision-next` admin, it should look like the same product family in the new brand colours. No unstyled default Payload screens on the main flows, in light and dark mode.

---

## 4. Workstream C — Forms and Resend email

### 4.1 Email transport
- `pnpm --dir apps-cms add @payloadcms/email-resend@3.90.1`
- In `payload.config.ts`:
  ```ts
  email: process.env.RESEND_API_KEY
    ? resendAdapter({ apiKey: process.env.RESEND_API_KEY, defaultFromAddress: process.env.EMAIL_FROM!, defaultFromName: 'Kenvision Techniks' })
    : undefined, // Payload logs emails to the console when no adapter is set
  ```
- **Without a key, nothing breaks.** Emails are written to the CMS log and the form still succeeds. Once `RESEND_API_KEY` and `EMAIL_FROM` are set and the container restarts, email goes live. No code change needed.
- All sending happens **in Payload** (collection hooks and endpoints), never in the browser. Nuxt never holds the Resend key.
- `lib/email/send.ts` wraps `payload.sendEmail` in try/catch. A failed email is logged to an `emailLog` field on the record and never fails the user's request.

### 4.2 Forms (every one: server-side validation, honeypot field, Cloudflare Turnstile token check, per-IP rate limit)

| Form | Page | Nuxt route → Payload | Result |
|---|---|---|---|
| Contact | `/contact` | `POST /api/enquiries` (`type: general`) | Staff alert + auto-reply |
| Corporate training request | `/corporate` | `POST /api/enquiries` (`type: corporate-training`) | Staff alert + auto-reply |
| Site survey ("Tell us about your site") | `/services` | `POST /api/enquiries` (`type: site-survey`) | Staff alert + auto-reply |
| Apply for an intake | `/apply/[intake]` | `POST /api/applications` | Saves `awaiting-payment` with a reference. Redirects to `/apply/confirmation?ref=…`. Email with M-Pesa instructions. |
| Submit M-Pesa code | `/apply/confirmation` and portal Payments | `POST /api/applications/[ref]/mpesa` (needs ref + email to match) | Status `payment-submitted`. Staff alert. |
| Verify certificate | `/verify` | `GET /api/certificates/verify?code=` | Public: name, course, date, status only |
| Sign in | `/login` | `POST /api/auth/login` | Session cookie (5.1) |
| Forgot password | `/login` (reset state) | `POST /api/auth/forgot` | Always returns the same "If that email exists…" message. Email with reset link. |
| Set / reset password | `/set-password?token=` | `POST /api/auth/reset` | Signs the user in and opens the portal |
| Change password | `/portal/account` | `POST /api/auth/change-password` | Needs the current password |
| Book a class | `/portal/book` | `POST /api/portal/bookings` | Creates an application linked to the student (`awaiting-payment`). Payment instructions shown in the portal. |

**Rate limits** (in-memory LRU in `server/utils/rateLimit.ts`. Fine on a single instance; move to Redis if scaled): login 5/min/IP and 10/hour/email · forgot 3/hour/email · public forms 5/10 min/IP · verify 30/min/IP.

**Turnstile:** `NUXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET`. If the secret isn't set, verification is skipped in dev only (`NODE_ENV !== 'production'`). In production, a missing Turnstile secret disables protected submissions with 503 while public pages and CMS remain available. CMS_FORM_SECRET remains required at startup.

### 4.3 Email templates (`apps-cms/src/lib/email/templates/*.ts`: plain HTML string builders, table layout, inline CSS, logo from site settings, text version for every email)

| # | Email | To | Trigger |
|---|---|---|---|
| 1 | Enquiry received (auto-reply) | Visitor | Enquiry `afterChange` create |
| 2 | New enquiry / new corporate request / new site survey | Staff list | Same |
| 3 | Application received: **how to pay by M-Pesa** (amount, number, reference, deadline) | Applicant | Application create |
| 4 | Payment confirmed: **set up your student account** (set-password link, intake details, joining instructions) | Student | Confirm endpoint |
| 5 | Payment not matched | Applicant | Reject endpoint |
| 6 | M-Pesa code submitted | Staff list | `mpesa` route |
| 7 | Password reset | User | Payload `forgotPassword` |
| 8 | Certificate issued (verify link) | Student | Certificate issue |
| 9 | New announcement (optional toggle on the announcement) | Audience | Announcement publish |

**Acceptance (C):** with `RESEND_API_KEY` unset, every form succeeds and the CMS log shows the rendered email. With a test key, every email arrives and displays correctly in Gmail and Outlook web.

---

## 5. Workstream D — Authentication and student portal

### 5.1 Session model (secure)
- Login: Nuxt `POST /api/auth/login` → Payload `/api/users/login` over the internal network. Reject unless `role === 'student'` **and** `student.access.portalAccess === 'active'` and it hasn't expired. Staff are told to use the CMS.
- Store Payload's JWT in the cookie `kv_session`: `HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=8h`, scoped to the **site domain only**. It's never readable by JavaScript and never returned in a response body.
- `server/middleware/session.ts` resolves `event.context.user` once per request (`/api/users/me`). It re-checks `portalAccess` every request, so a suspension takes effect immediately. Payload's `refresh-token` refreshes the session when it's within one hour of expiry.
- **CSRF:** every state-changing `/api/*` route checks `Origin`/`Referer` against `NUXT_PUBLIC_SITE_URL` (`server/utils/assertSameOrigin.ts`). SameSite=Lax adds a second layer.
- **Authorisation is enforced server-side.** Portal routes never take a `studentId` from the client; they derive it from the session. Payload access control (`ownRecordOrRole`) is the second layer.
- Logout clears the cookie and calls Payload `logout`.
- Security headers (`nuxt.config.ts` `routeRules` / `nitro`): `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy`, and a CSP allowing self, the CMS origin for images, Google Fonts and Turnstile. `Cache-Control: private, no-store` on `/portal/**` and `/api/portal/**`.
- Login errors are generic ("Email or password is incorrect"). Lockout after 5 attempts comes from Payload.

### 5.2 Portal pages (Nuxt, `app/pages/portal/*`, `definePageMeta({ middleware: 'auth', layout: 'portal' })`)

| Route | Make screen | Data (from the BFF, derived from the session) |
|---|---|---|
| `/portal` | Portal-Dashboard | Greeting, current/next class card, announcements, "Book your next course" (open intakes), learning progress |
| `/portal/classes` | Portal-Classes | Enrollments split into current, timetable (intake `dailyPlan`) and completed. Joining instructions, what to bring, trainer, venue. |
| `/portal/book` | Portal-Book / Portal-Book-Expired | Open intakes. The expired state shows when the registration deadline has passed or the intake is full. Hidden if `canBookClasses` is false. |
| `/portal/payments` | Portal-Payments | Payments list, balance due, M-Pesa instructions, "Submit M-Pesa code" for pending bookings, "Need an invoice?" (sends an enquiry) |
| `/portal/certificates` | Portal-Certificates | Certificates with verify link. Download via `/api/portal/files/:id` only if `canDownloadCertificates` is true. |
| `/portal/resources` | Portal-Resources | Resources grouped by course (`access.courses` plus `extraResources`). Download via `/api/portal/files/:id`. |
| `/portal/account` | (new, uses the same layout) | Name and phone (editable), email (read-only), change password, sign out |

**Private file download** (`server/api/portal/files/[id].get.ts`): load the file's owner (a resource or certificate), check the session student is entitled to it, then stream it from Payload with a server-only `PAYLOAD_API_KEY` (an API-key user with read access to `files` only). `Content-Disposition: attachment`, `no-store`.

Shared portal pieces: `layouts/portal.vue` (sidebar and top bar from Make), `components/portal/*` (ClassCard, AnnouncementList, PaymentRow, ResourceItem, CertificateCard, EmptyState, StatusChip). Loading skeletons and empty states on every page. Responsive down to 360 px.

**Acceptance (D):** the tests in 8.2 pass. A suspended student is signed out on their next click. A student who changes an ID in a request URL gets 404/403. Resource URLs don't work when copied into a signed-out browser.

---

## 6. Workstream E — Public site pages (Nuxt)

### 6.1 Foundations
- Delete `app/middleware/make-parity.global.ts`. Move `public/kenvision-make/` to `design-reference/`.
- Port tokens from `site.css` and `screens.css` into `app/assets/css/` (`tokens.css`, `base.css`, `components.css`). Keep the Make palette (`--kv-blue #2F3C9A`, `--kv-blue-d #222C78`, `--kv-ink #12163A`, `--kv-red #E3262E`, `--kv-ground #F5F6FA`, `--kv-line #E3E5EF`, `--kv-muted #5F6582`). Self-host the fonts.
- Add `@nuxt/image` with a Payload provider (`sizes`, `format=webp`, lazy loading, `placeholder`). Every image has `width`/`height` to avoid layout shift.
- `composables/useCms.ts`: typed `useAsyncData` wrappers (`usePage(slug)`, `useSiteSettings()`, `useIntakes(filters)`, `useIntake(slug)`, `useCourses()`) with ISR-style caching (`routeRules: { '/**': { swr: 300 } }` for public pages; `/portal/**` is never cached).
- A Payload `afterChange` hook calls Nuxt `POST /api/revalidate` (secret) to purge the cache, so edits show within seconds.
- `components/blocks/*`: one Vue component per block in 2.6, plus `BlockRenderer.vue`.
- `layouts/default.vue` with `SiteHeader` (CMS nav, mobile drawer, "Student login" button) and `SiteFooter` (CMS columns, contact, social, legal). Optional announcement bar.
- `error.vue`: branded 404 and 500 pages.
- SEO: `useSeoMeta` from each page's SEO fields, canonical URLs, OG images, JSON-LD (`Organization`; `Course` + `CourseInstance` on intake pages; `FAQPage` on Policies). Add `@nuxtjs/sitemap` (pages + intakes) and update `robots.txt` (disallow `/portal`, `/api`).
- Analytics: Plausible or GA4 via `NUXT_PUBLIC_ANALYTICS_*`, only loaded in production.

### 6.2 Page list

| Route | Make source | Source of content | Notes |
|---|---|---|---|
| `/` | index.html | `content-pages:home` blocks + live `nextIntakes`, `clients`, `testimonials` | Hero "We frown at paper hunters…", schedule teaser, security services, next intakes, four steps, five disciplines, clients, CTA band |
| `/schedule` | Schedule.html | `intakes` (published, upcoming), grouped by month | Filters: discipline, month, venue, search (query-string synced). "Training schedule 2026/27". |
| `/schedule/[slug]` | Intake.html | `intakes` + `courses` | About, day by day, what's included, booking policies, fee, seats left, Apply CTA (disabled when full or closed) |
| `/apply/[slug]` | Apply.html / Payment.html | `intakes` + Site Settings payment instructions | Step 1 details. Step 2 **"How to pay"** shows the M-Pesa instructions, amount and reference, with the option to enter the code now or later. |
| `/apply/confirmation` | Confirmation.html | Application by `ref` (+ email check) | "Your place is reserved". What happens next. M-Pesa code form. |
| `/corporate` | Corporate.html | `content-pages:corporate` + form block | Two options (scheduled intake / dedicated session), how it works, request form |
| `/services` | Services.html | `content-pages:services` | What we install, site-survey form |
| `/about` | About.html | `content-pages:about` + `team-members` | Two pillars, Talent Centre, timeline, team |
| `/contact` | Contact.html | `content-pages:contact` + Site Settings | Contact cards, map embed (static image link), message form |
| `/policies` | Policies.html | `content-pages:policies` (`policySections` + `faq`) | Sticky table of contents on desktop |
| `/verify` | Verify.html | Verify API | Also accepts `?code=` from the QR code on the certificate |
| `/login` | Login.html | — | Sign-in, forgot-password and "Check your email" states |
| `/set-password` | Login.html style | — | Token from the email; password strength meter |
| `/admin`, `/admin/*` | — | — | 301 to `https://cms.<domain>/admin` |

**"Production standard" means:** layout matches the Make design at 1440, 1024, 768 and 375 px · Lighthouse ≥ 90 for Performance, Accessibility, Best Practices and SEO on `/`, `/schedule` and an intake page · WCAG AA contrast, focus states, labelled inputs, keyboard-usable menus and filters · no console errors · every form has loading, success and error states.

---

## 7. Workstream F — Images and content seeding

### 7.1 Image slots (about 45 images)

| Page | Slots |
|---|---|
| Home | Hero (hands-on technician, workshop), security-systems feature, five discipline cards (automotive ECU/diagnostics, fire detection & suppression, access control/biometrics, CCTV/smart infrastructure, electrical/solar), four step icons (SVG, not photos), CTA band background |
| Schedule / Intake | One hero per course (reused from the course `image`), about 10 course images |
| Corporate | Team-training hero, dedicated-session image |
| Services | Hero, four "what we install" images (CCTV, access control, fire alarm, intrusion/perimeter) |
| About | Workshop hero, Talent Centre, timeline image, team photos (**client photos only, no stock faces presented as staff**; use initials avatars until real photos arrive) |
| Contact / Login / Verify / Apply | Side-panel images (workshop and classroom) |
| Clients strip | **Real client logos only, with permission.** Otherwise hide the block. |
| OG / social | 1200×630 branded composites |

### 7.2 Sourcing rules
- Unsplash or Pexels only. Search terms: "automotive diagnostics technician", "ECU programming laptop car", "fire alarm panel installation", "CCTV installation technician", "access control biometric", "electrical training workshop Africa", "technical training classroom Africa". **Prefer African settings and people.**
- No identifiable brands or logos, no watermarks, no AI-looking images.
- Record each one in `apps-cms/seed/images.json`: `{ slot, file, alt, credit, sourceUrl, license }`. Download with `scripts/fetch-images.mjs` into `apps-cms/seed/images/` (git-tracked; around 15 MB after resizing to a maximum 2000 px wide at 82% JPEG quality).
- The seed uploads them into `media` with `alt`, `credit`, `sourceUrl` and focal point set.

### 7.3 Seed script (`apps-cms/src/seed.ts`, idempotent with upsert by slug/code)
Site Settings (nav, footer, contact, M-Pesa placeholders clearly marked `TO CONFIRM`) · all `content-pages` with blocks and copy from the Make screens · five disciplines' courses · intakes from the client list (or the Make examples if it's late) · clients, testimonials, team · one demo student with an enrollment, resources, a payment and a certificate on **staging only** (`SEED_DEMO=true`).

**Acceptance (F):** `rg -l "unsplash.com/photo|placeholder|picsum|lorem" app server` returns nothing. Every rendered `<img>` comes from the CMS origin and has alt text.

---

## 8. Quality gates

### 8.1 Automated checks (CI on push, and locally before deploy)
- `pnpm build` (Nuxt) and `pnpm build:cms` both pass. `nuxi typecheck` and `eslint` clean.
- Vitest (CMS): access-control unit tests for every collection × role.
- Playwright (`apps-cms/tests` plus a new `tests/e2e` at the root): the flows in 8.2 run against `docker compose up` with a seeded database.

### 8.2 Must-pass scenarios
1. Visitor browses home → schedule → intake → applies → sees the M-Pesa instructions and reference → submits an M-Pesa code.
2. Staff signs in to the CMS → the dashboard shows the pending payment → **Confirm & grant access** → Student, Payment, Enrollment and User are created exactly once (clicking twice changes nothing).
3. Student opens the set-password link → sets a password → lands on `/portal` and sees the class, timetable, resources and payment.
4. The same link a second time is rejected. An expired link is rejected.
5. Student A cannot read Student B's payments, resources, files or certificates through the Nuxt API **or** directly via `cms.<domain>/api/*` with their token.
6. A student token is refused by Payload Admin (`/admin` shows "unauthorised").
7. Suspend the student in the CMS → their next portal request signs them out.
8. Sixth wrong password → locked. The forgot-password response is identical for real and unknown emails.
9. Resource file URL opened while signed out → 401. Signed in but not entitled → 403.
10. Contact, corporate and site-survey forms → enquiry in the CMS + staff email + auto-reply (or console log without a key). A bot submission (honeypot) is dropped silently.
11. Certificate verify: a valid code shows details, a revoked one shows "revoked", an unknown one shows "not found". No other personal data is shown.
12. Editor changes the homepage hero in the CMS → it appears live in under 10 seconds.

### 8.3 Manual QA (tomorrow morning)
Every route on iPhone Safari, Android Chrome, desktop Chrome, Safari and Firefox · tab through every form · zoom to 200% · test emails rendered in Gmail and Outlook · Lighthouse on three key pages.

---

## 9. Schedule (three parallel tracks)

**Track 1:** CMS and back office (A, B, CMS side of C) · **Track 2:** public site (E, F) · **Track 3:** auth, portal, forms BFF and deploy (D, Nuxt side of C, 11). Each track gets its own git worktree and branch, and they merge into `main` at the sync points.

### Thursday 3 Dec (build day)

| Time | Track 1 — CMS | Track 2 — Site | Track 3 — Portal/Infra |
|---|---|---|---|
| 08:00–09:00 | **All:** first commit of the current tree · branch protection · agree D1–D7 · send the 0.4 list to the client · **add the Resend DNS records** |
| 09:00–12:00 | Roles, auth config, collection changes (2.1–2.3), `files` collection, Site Settings additions | Tokens/CSS port, layouts, header/footer, `useCms`, BlockRenderer, Nuxt Image | Session model, middleware, CSRF/origin guard, rate limiter, security headers, login/forgot/reset/set-password routes |
| 12:00 | **Sync 1:** schema frozen → `migrate:create` → `generate:types` → merge |
| 12:00–15:00 | Confirm-payment endpoint + button, reject, resend-invite, suspend; access log hooks | Home, Schedule, Intake pages | Portal layout, Dashboard, Classes, Payments, private file route |
| 15:00–18:00 | Admin styling + dashboard (B); email adapter + 9 templates (C) | Apply flow + confirmation, Corporate, Services, Contact, Policies, About, Verify, Login/Set-password UI | Resources, Certificates, Book, Account; forms BFF (enquiries, mpesa, bookings, verify, Turnstile) |
| 18:00 | **Sync 2:** merge all → full flow works locally end to end |
| 18:00–21:00 | Seed script with client data, access-control Vitest | Image sourcing (7) + upload via seed; SEO, sitemap, error pages | VPS: Docker Compose prod, nginx, SSL for both domains, Postgres backups, env vars; deploy to **staging** |
| 21:00–23:00 | **All:** Playwright scenarios 8.2 on staging · fix list · Lighthouse pass |

### Friday 4 Dec (launch day)

| Time | Task |
|---|---|
| 08:00–10:00 | Fix overnight issues · manual QA (8.3) · client walkthrough on staging |
| 10:00–11:00 | Client enters/approves final content in the CMS (staging database becomes the production database, or a re-seed with approved data) · create staff accounts |
| 11:00 | **Go/no-go** using the checklist in section 12 |
| 11:30 | Production deploy · `payload migrate` · DNS switch · SSL check |
| 12:00–13:00 | Smoke test in production: a real application with KES 1 via M-Pesa through to portal sign-in; then delete the test records |
| 13:00 | **Live.** Monitor errors and email logs for the afternoon |

---

## 10. Cut line (if we fall behind, this order moves to next week, top first)

1. Portal "Book a class" (students can book through the public Apply page instead)
2. Announcement email notifications (#9)
3. Group-booking "Add trainee" UI (staff can add students manually in the CMS)
4. Certificate PDF generation (upload PDFs manually instead)
5. Live cache purge (fall back to a 5-minute cache)
6. Dashboard revenue tiles

**Never cut:** secure auth, private files, confirm-payment flow, working forms, M-Pesa instructions, migrations, backups, real images on public pages.

---

## 11. Production setup

### 11.1 Environment variables

**Nuxt** (`.env`)
```
NUXT_PUBLIC_SITE_URL=https://kenvisiontechniks.com
NUXT_PUBLIC_PAYLOAD_URL=https://cms.kenvisiontechniks.com     # public, for images
PAYLOAD_INTERNAL_URL=http://payload:3001                      # server-side calls
PAYLOAD_API_KEY=…                                             # files-reader API user
NUXT_REVALIDATE_SECRET=…
NUXT_PUBLIC_TURNSTILE_SITE_KEY=…
TURNSTILE_SECRET=…
NUXT_PUBLIC_ANALYTICS_DOMAIN=kenvisiontechniks.com
```

**Payload** (`apps-cms/.env`)
```
DATABASE_URL=postgres://kenvision:…@postgres:5432/kenvision
PAYLOAD_SECRET=…                 # 32+ random bytes
PAYLOAD_PREVIEW_SECRET=…
CMS_URL=https://cms.kenvisiontechniks.com
SITE_URL=https://kenvisiontechniks.com
NUXT_REVALIDATE_URL=http://nuxt:3000/api/revalidate
NUXT_REVALIDATE_SECRET=…
RESEND_API_KEY=                  # ← paste when the client supplies it; restart payload
EMAIL_FROM=no-reply@kenvisiontechniks.com
STAFF_NOTIFICATION_EMAILS=training@…,info@…
```

### 11.2 Infrastructure
- `docker-compose.prod.yml` at the root: `postgres:17` (internal only, volume `pgdata`), `payload` (runs `payload migrate && next start -p 3001`, volumes `media` and `private-files`), `nuxt` (`node .output/server/index.mjs`). Restart policy `unless-stopped`. Health checks on all three.
- nginx: two server blocks with Let's Encrypt (certbot), HTTP→HTTPS, `client_max_body_size 50M`, gzip/brotli, long cache on `/_nuxt/*` and media.
- **Backups:** nightly `pg_dump` + `tar` of the media and private-files volumes → off-server storage (e.g. Backblaze B2 / R2), kept for 14 days. **Run a test restore before launch.**
- Monitoring: Sentry (Nuxt and Payload) through `SENTRY_DSN`. UptimeRobot on `/`, `/api/health` and `cms…/api/health`.
- Firewall: only ports 80 and 443 (plus SSH by key) open. Postgres is never exposed.

---

## 12. Go-live checklist (go/no-go at 11:00 Friday)

- [ ] All 8.2 scenarios pass on staging
- [ ] Lighthouse ≥ 90 on `/`, `/schedule`, one intake page
- [ ] No placeholder images or `TO CONFIRM` text (`rg "TO CONFIRM"` in the CMS export and rendered pages)
- [ ] M-Pesa number and instructions confirmed by the client **in writing**
- [ ] Policies and payment terms approved by the client
- [ ] Super-admin password changed. `apps-cms/.initial-admin-credentials` deleted. Staff accounts created with the right roles.
- [ ] `RESEND_API_KEY` set and domain verified, **or** client has accepted launching with emails logged only (staff then check the CMS dashboard for new items)
- [ ] Turnstile keys set
- [ ] `devtools: false`. No demo seed data in production.
- [ ] Backups running and one restore tested
- [ ] Sentry and uptime monitors receiving data
- [ ] DNS + SSL valid for both domains. `www` redirects to the apex.
- [ ] `robots.txt` allows the site and disallows `/portal` and `/api`. Sitemap submitted to Google Search Console.
- [ ] Rollback ready: previous image tags noted, DB backup taken right before deploy

**Rollback:** `docker compose -f docker-compose.prod.yml up -d --no-deps nuxt payload` with the previous image tags, plus a DB restore from the pre-deploy dump if a migration ran.

---

## 13. Right after launch (week of 7 Dec)

1. Online payments: M-Pesa Daraja STK push + C2B callback that auto-matches `mpesaCode` → reuses the same "confirm & grant access" service. Then PayPal/card.
2. Replace stock photos with a client photo shoot (the manifest shows every slot).
3. Staff-facing reports (revenue, enrolments by country), as in the Make admin dashboards, built as Payload custom views.
4. Certificate PDF generation with QR code to `/verify?code=`.
5. Redis-backed rate limiting if we scale beyond one instance.

## Implementation status — A and B, 3 December

A and B implemented in the local workspace. The CMS has the expanded content builder and collections, role and field permissions, active/expired/suspended student access, private Files, transactional payment confirmation with PostgreSQL row locking and duplicate-code protection, staff actions, SEO/redirect plugins, generated types, and a tested fresh-database migration. The existing local database was backed up before schema reconciliation, its administrator role upgraded, and intake slugs backfilled without deleting records.

B adds the Kenvision blue/red admin theme, dark mode styling, grouped navigation and status chips, branded login, role-aware dashboard, and confirmation/invite/access/certificate controls.

Verified: both production builds; dashboard permission tests (3); isolated PostgreSQL acceptance for simultaneous and repeat confirmation, duplicate code rejection, student isolation, registrar role escalation prevention, suspension, CMS admin exclusion, private download bytes, anonymous/unentitled download denial, direct Files API denial, and certificate download restriction. Live local staff sign-in and session work; anonymous Nuxt portal/file requests return 401.

Browser visual comparison has not been performed. Workstreams C–F and production infrastructure/launch gates remain separate. No production deployment or DNS changes were made. See `docs/CMS_OPERATIONS.md` and `apps-cms/src/migrations/README.md` for staff and migration operations.


## Implementation status — C and D, 3 December

C and D are implemented locally. Native Nuxt forms cover enquiries, applications, M-Pesa submission, certificate verification, login, password setup/reset, account updates and portal bookings. The seven portal pages include loading/error/empty states, timetable and joining details, payment instructions, resources and certificate downloads. Legacy login, application and portal screen URLs redirect to the native routes.

The BFF enforces same-origin writes, rate limits, honeypots, server-side Turnstile checks, student-only HttpOnly sessions, per-request access checks, session refresh, and private response headers. File downloads use the student's JWT against the CMS entitlement-checking download endpoint; no privileged file-reader key is needed in the browser or BFF.

Payload owns the nine HTML/plain-text email templates and Resend transport. Without a key, the console adapter logs previews. Failed transactional deliveries are recorded without rejecting saved submissions. M-Pesa submission stays pending until staff confirmation.

Validation: Nuxt typecheck and both Nuxt/CMS production builds pass; all 14 BFF security integration checks pass using mocked CMS and Turnstile responses. A separate fresh PostgreSQL acceptance run passes email hooks, application lookup/email matching, M-Pesa notification idempotency, invitations, single-use and expired reset links, login lockout, student booking/profile restrictions, certificates, announcements, all nine templates, and failed-delivery logging.

Still required before launch: actual Resend delivery and Gmail/Outlook rendering, live Turnstile keys, browser comparison at target viewports, and full staging end-to-end scenarios. E/F public-site migration/content and production infrastructure remain outstanding. No production deployment or DNS change was performed.


## Implementation status — E and F, 3 December

Native CMS-driven public pages now replace the served Make screens. The original export is preserved under `design-reference/kenvision-make`; no prototype HTML/assets are shipped from `public/kenvision-make`. The schedule supports query-synced discipline/month/venue/search filters, and intake pages display current CMS dates, fees, capacity, day plans and application availability. All CMS page block types render, including live intake/client/testimonial/team lists, FAQs, policy navigation and enquiry forms. Header/footer/navigation/announcement content comes from Site Settings.

Public queries have five-minute server caching with secret-authenticated publish/update/delete invalidation hooks. Draft previews bypass cache, require the configured preview secret and send noindex/no-store. Metadata, canonicals, Organization/Course/CourseInstance/FAQPage data, sitemap, robots, branded errors, optional production analytics and admin redirects are implemented.

The seed preserves existing native editorial sections and payment/navigation settings, upserts courses/intakes, uploads attributed source images, creates a branded social image and fills native content pages. Eight stock source photos are reused across slots; generated WebP renditions, focal points, dimensions, alt text and responsive/lazy image delivery reduce runtime payload. Inter/Inter Tight are self-hosted as Latin variable WOFF2 fonts with license notices. Demo seeding is explicitly restricted to `DEPLOY_ENV=staging` plus `SEED_DEMO=true`. Empty client, testimonial and team blocks remain hidden until approved real records exist.

Verified: 66 browser route/viewport combinations (11 routes at 320/375/414/768/1024/1440), loaded CMS images with dimensions/alt, no horizontal overflow, no browser page errors, query filter persistence, native 404 and permanent admin redirect. Local database-backed checks pass draft isolation, configured preview, publish/update/unpublish cache invalidation and unauthorised purge rejection. See `docs/qa` for recorded results and `docs/PUBLIC_SITE.md` for operation and seed details.

Remaining launch dependencies: client-approved schedule dates/fees, final legal policy text, confirmed M-Pesa instructions, real team/client/testimonial records, live email/Turnstile configuration, manual device testing and production infrastructure/deployment. No DNS or production changes were made. Lighthouse measurements are recorded separately; do not assume production scores from local checks.

Final local Lighthouse mobile simulation: Home 93 / Schedule 99 / Intake 98 for performance; all three 100 for accessibility, best practices and SEO. Recorded in `docs/qa/lighthouse.json`.

Seed idempotency check passed: a repeat run preserved local collection counts (6 published pages, 14 courses, 17 intakes, 18 media). Existing extra media were preserved.


## mkbuilds deployment — 3 December

Replaced `https://kenvision.mkbuilds.live` with this Nuxt site and deployed Payload at `https://kenvision-cms.mkbuilds.live/admin`. Linux-built containers run as the separate `kenvision-v4` Compose project, with persistent PostgreSQL and public/private upload directories. All local CMS records and uploaded bytes were copied, with local origins rewritten for public HTTPS. The original server deployment is retained for rollback.

Legacy migration preserved 40 course mappings, 3 accounts (including their password hashes/salts), 2 student profiles and 3 pending enrollments. Shared course slugs were reused; the destination contains 53 courses, 17 public example intakes, 29 content-page records and 18 media records. Imported legacy bookings use unpublished closed intakes and require staff timetable review. The complete old schema/data is additionally retained in an archive database.

Public desktop/mobile route and image checks passed. Live checks passed staff sign-in/Secure cookies, student isolation/admin exclusion, anonymous file denial, foreign-origin rejection, and fail-closed missing-Turnstile behavior; temporary QA records were deleted. Health checks and nightly backups are installed. Pre-replacement backups were copied off-server, and database restores were exercised.

Turnstile and Resend credentials were not supplied (the private credential request was declined). Public pages and CMS are live; protected form/student sign-in submissions remain disabled, and emails are logged rather than delivered. Confirm payment instructions, dates/fees and policy copy before a customer launch. This mkbuilds deployment does not change the client's primary domain. See `deploy/README.md` for operations, integration configuration and rollback.
