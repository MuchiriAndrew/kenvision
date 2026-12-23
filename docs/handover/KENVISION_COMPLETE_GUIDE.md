# Kenvision website and CMS — complete operating guide

> **Out of date for the CMS.** The CMS was redesigned on 23 December 2026. Sections 3 and 5 to 8 below describe the old one, including its payment steps, menus and staff accounts. Use the [CMS guide](CMS_GUIDE.md) instead. For launch status, see [Going live](../GO_LIVE.md).

Version: 14 December 2026. Audience: Kenvision management, admissions, finance, trainers and website editors. This guide describes the current implementation and the intended customer journey. It contains no passwords or server secrets.

## 1. Start here: systems and current status

| System | Address | Used by |
| --- | --- | --- |
| Public website | https://kenvisiontechniks.com | Visitors, applicants and customers |
| Student sign-in | https://kenvisiontechniks.com/login | Students with provisioned accounts |
| Student portal | https://kenvisiontechniks.com/portal | Signed-in students with active access |
| Staff CMS | https://cms.kenvisiontechniks.com/admin | Authorised staff |
| Certificate verification | https://kenvisiontechniks.com/verify | Employers, students and other verifiers |

The website is live with HTTPS. The public pages read content from the CMS. Staff use the CMS to maintain content and run admissions. Students use the website portal; they do not use the staff CMS.

**Current launch dependencies:** Turnstile is not configured, so protected applications, enquiries, student sign-in and password recovery remain unavailable. Email transport is not configured, so application messages, setup invitations and other notifications are not delivered. Payment recipient details, training dates/fees and final policy wording require client approval. Do not treat the workflows below as successful production acceptance of submissions or email delivery.

The website does not perform an automatic M-Pesa checkout or verify a transaction with M-Pesa. Customers pay using the published instructions and submit a transaction code. Staff verify that code against the actual payment records.

The original preview environment on mkbuilds is separate from the client production environment. Preview test accounts and synthetic certificates are not production customer accounts. Production test fixtures were removed at launch.

## 2. Sitemap and page purposes

| Route | Purpose | Main next action |
| --- | --- | --- |
| `/` | Brand introduction, upcoming intake highlights, disciplines, services and training steps | Explore schedule or corporate training |
| `/schedule` | Filter training by discipline, month, venue and search | Open an intake |
| `/schedule/:slug` | Intake dates, venue, fee, course information, requirements and programme | Apply for that intake |
| `/apply/:slug` | Applicant/contact and booking details for the selected intake | Submit application |
| `/apply/confirmation` | Look up application using its reference and matching email; payment instructions and M-Pesa code submission | Submit code and wait for review |
| `/corporate` | Scheduled group training and dedicated team training | Send a corporate enquiry |
| `/services` | Installation/service offerings | Request a site survey |
| `/contact` | General, booking and support enquiries | Send a message or call/email |
| `/about` | Company introduction and approach | Schedule or contact |
| `/policies` | Booking policies and frequently asked questions | Review terms before paying |
| `/verify` | Public certificate-code check | Enter code or open verification URL |
| `/login` | Student sign-in and password recovery | Open portal |
| `/set-password` | Set/reset a password using a valid invitation token | Sign in |
| `/portal` | Student dashboard and relevant notices | Open classes, resources, payments or certificates |
| `/portal/classes` | Student enrolments/class details | Review class information |
| `/portal/resources` | Materials the student is entitled to access | Download allowed material |
| `/portal/payments` | Payment/application history and booking support | Review status or raise an enquiry |
| `/portal/book` | Existing student booking journey | Apply for another available class |
| `/portal/certificates` | Student certificate records | Download permitted PDF or verify code |
| `/portal/account` | Student profile/account functions | Update permitted profile fields or password |
| `/:slug` | Other published CMS content pages | Follow page links |

Compatibility routes: `/apply` opens an intake from its query parameter or returns to the schedule; `/confirmation` redirects to `/apply/confirmation` while retaining its query; `/payment` redirects to `/apply/confirmation`. Website `/admin/*` points to the separate staff CMS. These are supporting routes, not additional customer landing pages.

The schedule filters remain in the URL, allowing customers to share and reload a filtered view. Future start dates determine which intakes appear as upcoming. A published intake can still refuse applications when closed or beyond its registration deadline. Publishing alone does not make every intake bookable.

```mermaid
flowchart TD
  A[Visitor lands on homepage] --> B[Training schedule]
  B --> C[Intake detail]
  C --> D[Application and payment review]
  D --> E[Student portal]
  A --> F[Corporate training enquiry]
  A --> G[Services and site survey]
  A --> H[About and contact]
  A --> I[Public certificate verification]
```

## 3. Customer journey: first booking to portal

1. The visitor explores the homepage or follows a direct course/intake link.
2. They open **Training schedule**, use filters and inspect an intake. An intake is a dated delivery of one or more courses; a course is the subject/catalogue record.
3. They check dates, venue, currency, fee, availability, requirements and policies, then choose Apply.
4. They enter the requested applicant and booking details and accept the policies. The system creates an application with a reference and an awaiting-payment state. It does not yet grant class access.
5. They keep the reference and booking email. These identify the application when looking it up on the confirmation page.
6. They pay using the configured M-Pesa instructions and submit the transaction code. The application becomes payment-submitted. A submitted code is a request for review, not proof of receipt.
7. Staff compare the transaction against real payment records and confirm or reject it in the CMS.
8. Confirmation creates or reuses the student and login account, records the confirmed payment, creates enrolments and activates access to the intake's courses. Staff send a password setup invitation through the supported action; delivery needs the configured mailer.
9. The student sets a password, signs in at `/login` and uses the portal. There is no open student self-registration screen: accounts are provisioned after payment confirmation.

```mermaid
flowchart TD
  A[Choose an open intake] --> B[Submit application]
  B --> C[Receive reference and payment instructions]
  C --> D[Pay and submit M-Pesa code]
  D --> E{Staff verify actual receipt}
  E -->|Confirmed| F[Payment recorded and enrolment created]
  E -->|Rejected| G[Reason communicated to applicant]
  F --> H[Student access activated]
  H --> I[Password setup invitation]
  I --> J[Sign in to student portal]
```

**Groups:** complete the named trainee details before confirmation. Each learner needs their own email/account. Staff accounts must not be reused as student booking emails; confirmation refuses an applicant email belonging to a staff account. The booking contact and each participant should be checked carefully before granting access.

**Returning students:** students with booking permission use Portal → Book a class. The new booking still follows application/payment review. Signing in or having access to one course does not grant all courses.

## 4. Other visitor journeys

### Corporate training

The customer visits `/corporate`, chooses scheduled places or requests a dedicated session, and supplies organisation, trainee count and requirements. The form creates an **Admissions → Enquiries** record with corporate-training type. Staff follow up, agree scope, dates and price, then arrange the appropriate intake/application. An enquiry does not automatically create a quote, student, payment or enrolment.

### Services and surveys

The customer visits `/services`, reviews the offerings and sends site location, organisation and requirements. The form creates a site-survey enquiry. Staff contact the customer and arrange a survey/proposal. Survey scheduling, quotation approval, installation delivery and service invoicing are handled by staff outside this website workflow.

### General contact and student support

`/contact` captures a topic, contact details and message. Staff review **Admissions → Enquiries**, follow up and maintain the enquiry status/notes available in the record. While submissions are unavailable, use the displayed phone/email; a visible form does not guarantee an online request was sent.

### Certificate checks

A verifier enters a certificate code at `/verify` or follows a code-specific verification URL. The result returns validity status, student name, course and issue date. A missing code returns not-found; a revoked record must not be treated as valid. Verification does not expose private course materials or make the certificate PDF public.

## 5. Daily staff operating workflow

### Admissions and finance

1. Open the CMS dashboard and review payments needing confirmation, new applications and enquiries.
2. Open **Admissions → Applications** and inspect the applicant, intake, group trainees and submitted M-Pesa code.
3. Verify the actual money received. Check amount, currency, payer/reference and receipt date. Do not confirm based only on an uploaded or typed code.
4. Use **Confirm payment & grant access** on the application and enter the confirmed payment details. This action performs the related account, student, payment, enrolment and access work together.
5. If unmatched, use **Reject payment** and provide a useful reason. Contact the customer using an available channel.
6. Inspect the resulting Student, Enrolment and Payment records. Check course entitlements and whether the invitation was delivered.

Repeated confirmation of the same application is guarded against duplicate payment/enrolment creation. A transaction code already used elsewhere is rejected. Do not create a second manual payment to work around a failed action without first investigating the existing records. Editing a Payment status alone is not the same as using the application confirmation workflow.

### Students and access

Open **Students → Students**, select a learner and inspect the **Access** tab. Staff control portal access, expiry, course entitlements, extra resources, class-booking permission, certificate-download permission and balance. Account suspension/expiry affects subsequent protected requests. Use the student invitation action to resend setup after correcting an email or delivery problem. Access changes are audited.

**Users** are login identities. **Students** hold learner profiles and access rights. **Enrolments** connect a learner to an intake. These records serve different purposes; creating a User alone does not create a valid learner journey.

### Teaching and resources

1. Maintain the course catalogue in **Training → Courses**.
2. Create delivery dates in **Training → Intakes**, link the courses and complete venue, fees, capacity, deadline, programme and publication/status fields.
3. Use **Students → Enrolments** to maintain class participation, such as confirmed, in-progress and completed states.
4. Upload private PDFs/materials to **Training → Files**.
5. Create **Training → Course Resources**, link each file to the appropriate course, set ordering and publish it. Students need the course entitlement or explicit extra-resource access.
6. Use **Training → Announcements** for published student notices and their audience settings. A draft/unpublished notice is not a delivered portal announcement.

### Certificates

1. Confirm the student has actually completed the required training.
2. Prepare the certificate PDF outside this system. Automatic certificate artwork/PDF generation is not implemented.
3. Upload the PDF under **Training → Files**.
4. Create a record under **Students → Certificates**, linking the learner, course and certificate file. Check the generated unique code and dates.
5. Use the **Issue** action, which requires an attached PDF, marks the record valid, timestamps issuance and attempts the notification email.
6. Check Portal → Certificates and the public verification code. PDF download also requires active portal access and certificate-download permission.
7. If necessary, change the certificate status to revoked and confirm the verification result reflects that status. Revocation does not delete the historical record.

```mermaid
flowchart TD
  A[Confirmed enrolment] --> B[Training and course resources]
  B --> C[Staff confirm completion]
  C --> D[Prepare and upload private certificate PDF]
  D --> E[Create certificate record]
  E --> F[Issue certificate]
  F --> G[Student download subject to access]
  F --> H[Public code verification]
```

## 6. CMS content ownership: what to edit and where

| Visible content or function | CMS location | Notes |
| --- | --- | --- |
| Homepage headings, introductory text, hero image and calls to action | Website → Content Pages → home → Sections | Reorder and edit native blocks; check links |
| About, corporate, services, contact and policies page content | Website → Content Pages → relevant slug → Sections | Page content is distinct from system form labels |
| Additional informational pages | Website → Content Pages | Use a unique slug; publish and add navigation where appropriate |
| Homepage upcoming-intake section | Content Pages → home → Next Intakes block, plus Training → Intakes | Block sets heading/limit; intake records supply data |
| Discipline tiles | Content Pages → home → Disciplines block | Edit titles, images and target filter URLs |
| Service cards | Content Pages → services → Card Grid | Edit descriptions, pictures and links |
| Form section heading | Content Pages → relevant page → Form Embed | Form type selects the supported enquiry workflow |
| Course catalogue descriptions and images | Training → Courses | A course is distinct from a dated intake |
| Dates, fees, venue, seat limit, status and programme | Training → Intakes | Registrar/admin controls protected schedule and financial fields |
| Public photos, video, logos and alt text | Collections → Media | Public uploads; never put paid materials here |
| Header navigation and public-site logos | Globals → Site Settings | Header logo and light footer logo are separate uploads |
| Announcement bar | Site Settings → Announcement Bar | Enable, text and link |
| Main contact phone, email and address | Site Settings | Used in footer and shared contact sections |
| Footer text, columns, links and copyright | Site Settings | Test links after editing |
| Default metadata/share image | Site Settings → Default SEO | Page-specific SEO overrides apply where configured |
| Individual page SEO | Content Pages → SEO | Title, description and share image |
| Client logos | Website → Clients | Shown when a corresponding section is present and records qualify |
| Testimonials | Website → Testimonials | Publish only approved quotations |
| Team profiles | Website → Team Members | Shown by team sections; use approved identities/photos |
| Old URL destinations | Collections → Redirects | Add mapping for moved content and check the result |
| M-Pesa number/type and payment wording | Site Settings → Payment Instructions | Finance/admin control; obtain approval before collecting payments |
| Sender name, reply-to and notification recipients | Site Settings → Email Settings | These do not configure the email provider/API key |
| Applicant, payment and enquiry records | Admissions → Applications / Payments / Enquiries | Operational records, not marketing page copy |
| Learner access, bookings and certificates | Students group | See staff workflow above |
| Staff accounts and roles | Settings → Users | Super-admin only for user creation/role assignment |

Content block types include Hero, Stats, Card Grid, Steps, Next Intakes, Disciplines, Clients Strip, Testimonials, Split, Timeline, Team, FAQ, Policy Sections, Form Embed and CTA Band. The public page shows the blocks actually present in its Sections array. Empty dynamic client/testimonial/team sections can be omitted; creating a record does not insert a new section automatically.

**What currently needs a developer:** form field labels/options and layout, validation rules, form-section helper copy, sign-in/portal interface text, fixed Student Login/Apply header buttons, permission rules, admission actions, infrastructure settings and the CMS header logo assets. Some legacy CMS fields remain for migration compatibility; not every field is rendered by the native website. The live site uses native content pages; avoid switching Render Mode to a legacy prototype or editing copy overrides as a routine content workflow.

**Hero video:** the supplied homepage hero poster is linked to the imported reference video. The background autoplays muted and loops without a control. Changing arbitrary hero imagery does not automatically attach a different video. Ask a developer to change video behavior/source rather than expecting a generic video picker.

**Known content gap:** homepage discipline tiles currently repeat/mismatch some imagery. Correct those assignments in Content Pages → home → Disciplines. Approve all schedule, testimonial/client and policy content before treating it as final business information.

### Safe publishing routine

1. Open the right content record and confirm its slug.
2. Edit copy, images, sections or links; use descriptive alt text for meaningful images.
3. Save the draft and use Preview to review unpublished page content. Keep preview URLs private.
4. Publish when approved. Saving a draft alone does not update the public page.
5. Open the public route on desktop/mobile and follow its main action. Check the footer/navigation if changed.
6. CMS changes trigger cache invalidation when the integration is configured; normal public CMS reads also have a five-minute cache. If a change does not appear, confirm publication, record/slug and cache invalidation before repeatedly editing it.

Content Pages retain draft versions (up to 30 per document). Review versions before reverting a page. This is separate from restoring a full production database.

## 7. Staff accounts, roles and student security

A super-admin opens **Settings → Users → Create New**, enters full name, email and a strong password, chooses the appropriate staff role and saves. Share the CMS URL and initial password securely. There is no dedicated staff invitation workflow. Email recovery depends on mail delivery being configured. Avoid shared staff accounts.

| Role | Typical responsibility | Important limits |
| --- | --- | --- |
| super-admin | Overall administration, users, roles and all business content | Grant sparingly |
| registrar | Applications, students, enrolments, intakes, resources and certificates | Cannot manage staff roles |
| finance | Payment review/records and payment settings; read access needed for reconciliation | Does not generally edit teaching/marketing content |
| editor | Website pages, media, courses/resources, announcements and enquiries | Cannot confirm payments; protected intake dates/fees remain restricted |
| student | Own website portal and permitted resources | No CMS admin-panel access |

The legacy `admin` value is treated as super-admin in the permission code. Use super-admin for new administrative accounts. A staff account does not automatically double as a student portal account. Log out and back in after a role change to refresh the session.

Portal access is checked on protected requests. Students see their own learner records; downloads are routed through authenticated access checks. **Media** is publicly accessible; **Files** is for private documents. The public certificate check deliberately shows a limited achievement summary by code.

## 8. Operational checks, troubleshooting and launch checklist

| Symptom | Check / response |
| --- | --- |
| Online submissions temporarily unavailable | Configure genuine Turnstile keys for the production domain; do not disable spam checks |
| No setup/reset/notification email | Configure provider credentials and approved sender/domain, inspect delivery logs, then resend using the relevant action |
| CMS says unauthorised | Confirm staff role under Users, then log out and back in |
| Student cannot open portal | Confirm role=student, linked Student, active access, non-suspended status and non-expired access |
| Student cannot see a resource | Confirm published resource, linked course entitlement or extra resource and private file attachment |
| Certificate PDF unavailable | Confirm file attached, active student, correct ownership and certificate-download permission |
| Payment code submitted but no access | Staff still need to verify and confirm the application |
| Intake missing from upcoming list | Check future start date, publication, filters and status; expired intakes are not upcoming |
| Application refused | Check intake publication, open/filling state, registration deadline, required details and policy acceptance |
| Content edits not visible | Confirm published native record, correct slug, preview versus public view, and cache invalidation |
| Old website appears | Check DNS resolution and browser caching; production is on the client server |

Before customer onboarding: approve payment recipient/instructions, dates/fees, venues and policies; configure Turnstile; configure and verify outbound email; resolve the client's incoming-mail DNS/provider choice; test one controlled application → real payment review → invitation → sign-in → resources → certificate flow; remove any controlled test data afterwards. Real customer payments must not be used as dummy fixtures.

Daily: review applications/payments/enquiries, respond to customers, monitor intakes and access issues. Before each intake: check programme, capacity and resources, publish targeted notices. After training: maintain completion, prepare/issue certificates and check verification. Periodically: review staff access, approved content and backup recovery.

The client server runs the website, CMS and private PostgreSQL database under `/var/www/kenvision`. HTTPS is managed by Nginx/Let's Encrypt. Daily backups run at 03:15 server-local time with fourteen-day retention. A recurring off-server backup destination still needs to be arranged; manual off-server copies exist. Use the engineering deployment runbook for releases, rollback and restore. Do not restore an old database over new customer activity as a routine code rollback.

## 9. Glossary and ownership handover

| Term | Meaning |
| --- | --- |
| Course | Subject/catalogue content |
| Intake | A scheduled delivery with dates, venue, fee and linked courses |
| Application | A booking request awaiting payment review/confirmation |
| Enquiry | A question or request for contact; does not grant enrolment |
| Payment | Recorded financial transaction and review outcome |
| User | Authentication account and role |
| Student | Learner profile and access entitlements |
| Enrolment | Connection between learner and intake |
| Resource | Published learning item linked to a course/private file |
| Certificate | Achievement record, unique verification code, PDF and validity status |
| Media | Public website assets |
| Files | Private documents protected by download checks |

Suggested owners: management approves terms, pricing and permissions; admissions/registrar owns bookings, learners and class records; finance verifies receipts; trainers provide programme/materials/completion evidence; editors maintain approved public content; the technical maintainer owns integrations, hosting, releases and recovery.

Engineering references in the repository: `deploy/CLIENT_SERVER.md`, `docs/CMS_OPERATIONS.md`, `docs/PUBLIC_SITE.md`, `apps-cms/src/collections`, `apps-cms/src/globals/SiteSettings.ts` and `app/pages`. This guide supersedes historical launch-status statements in older documents. Revisit it whenever a workflow, permission or integration changes.
