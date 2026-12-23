# Field map: the design against our CMS

Phase 0 of the [build plan](spec/04-build-plan.md). Written on 23 December 2026 from the code in `apps-cms/` and read-only queries on the staging database. No code or data was changed.

**Read the decisions first.** The tables after them are the reference for building.

| Word | Meaning |
|---|---|
| exists | We store it, and the label and meaning already match |
| relabel | We store it. Only the label, the option names or how it is shown changes. No database change |
| new | Nowhere to store it yet. Needs a migration |
| unsure | The design and our data disagree. See the decision named in the row |

## 1. Decisions needed

The design's rule is to stop and ask when it disagrees with our data. These are the places where it does.

### Before phase 4: how payments and bookings work

**D1. A payment waiting to be checked has no payment record today.**
When a student sends an M-Pesa code, we save it on the application (`status: payment-submitted`). A row in `payments` is only made once staff confirm. The design's Payments list, its To confirm status, reject and "put back" all need a row from the start. `payments.student` is also required, but the student account does not exist until confirmation.
*Recommended:* create a To confirm payment when the code arrives, linked to the application, with the student left empty until it is confirmed. Allow more than one payment for each application, so a rejected one stays in the history when the student sends a new code. The code must be unique among payments that are not rejected.

**D2. Confirming a payment and confirming a place are one step today, two in the design.**
Today one button records the payment, creates the student, books the place and sends the password link, all or nothing. The design has Confirm payment and then Confirm place (APP-1). Automatic M-Pesa confirmation through Tumizi also does it all in one step.
*Recommended:* keep one step. Confirming a payment also confirms the place when the intake is chosen and the policies are agreed. Keep the Confirm place button for applications where the payment was confirmed but the place was not.

**D3. "New" applications would always be empty.**
Applications from the website start as `awaiting-payment`, not `new`. The dashboard total and the "applied for a class" tasks count New only.
*Recommended:* start website applications as New. They move on by themselves when the student pays, or when staff open and review them. The booking and payment code already accepts New.

**D4. Rejecting a payment closes the application today.**
Today it becomes `rejected` and the student cannot send another code. PAY-6 sends it back to Waiting for payment.
*Recommended:* follow the design.

**D5. Nothing says what happens to the student when a confirmed payment is rejected (PAY-7).**
By then they have portal access and a place in the class.
*Recommended:* put the enrolment back to Waiting for payment, which frees the place, and turn portal access off if they have no other confirmed class. Show this in the reject dialog before staff agree.

### Before phase 2: access

**D6. The role lists take access away from some roles.** Nobody is affected yet: staging has one staff account, a super admin.

| Role | Loses | Gains |
|---|---|---|
| Registrar | Payments: today they can confirm, edit and delete them. They keep courses and intakes | Enquiries |
| Finance | The Students list, and the payment part of Website settings | Reports |
| Editor | Courses, intakes, resources and announcements, and Website settings | |

*Recommended:* use the design's lists. Finance still needs to search student names inside the payment form, so allow name lookup only.

**D7. Receipts are public today.** `payments.receipt` is stored in `media`, which anyone with the address can open. Finance also cannot upload there.
*Recommended:* store receipts in the private `files` collection. One payment on staging has a receipt to move: the KES 10,000,000 test payment.

### Before phase 6: certificates

**D8. We have nothing that makes the certificate file.** Today staff must attach a PDF before a certificate can be issued. CLS-7 issues a whole class at once.
*Recommended:* generate the PDF with the name, course, date, code and QR code. **Kenvision has to supply** the certificate layout, the signature and the exact wording.

### Smaller ones: I will use the recommendation unless told otherwise

| # | Difference | Recommendation |
|---|---|---|
| D9 | End date, last day to apply, fee and places are required on every save. Three old closed intakes have none of them and could never be saved | Require them when opening an intake (INT-2), not when saving a draft or closed one |
| D10 | An application's email and phone, and a student's email, are required today and optional in the design | Keep them required. Emails and accounts depend on them |
| D11 | A course's short summary, a testimonial's quote and an announcement's message are required today and optional in the design | Keep them required, with a message in the same style |
| D12 | A resource must have one course. The design shows one for "All fencing courses" | Keep one course for now |
| D13 | New password: at least 10 characters today, 12 in the design | 12 for staff. Existing passwords keep working |
| D14 | Course and page content and M-Pesa instructions are formatted text. The design calls them long text | Keep the formatting editor. Plain text would lose links and headings |
| D15 | How it is taught allows several answers today. No course has more than one | Show choose one. Keep the field |
| D16 | Attendance is one typed percentage on the enrolment | Work it out from the daily marks. Keep old values for classes with no marks |

## 2. How things stand

| | |
|---|---|
| CMS | Payload 3.90.1, Next.js 16.3.3, React 19.2.6 |
| Database | PostgreSQL 17. Staging is the `kenvision_staging` database, beside `kenvision` in the same server |
| Hosting | Docker on the client's server, behind nginx. CMS and website are separate images |
| Email | SMTP or Resend. Staging only logs emails and does not send them |
| Payments | Tumizi confirms some M-Pesa payments automatically. Others are confirmed by staff |
| Existing custom screens | Dashboard, logo, status labels, and action boxes for applications, students and certificates. Theme in `custom.scss` |

Records on staging:

| Collection | Count |
|---|---|
| `applications`, `enquiries`, `certificates`, `course-resources`, `announcements`, `files`, `redirects` | 0 |
| `payments` | 1, the test payment |
| `enrollments` | 3, all waiting for payment |
| `students` | 2 |
| `intakes` | 59: 56 open, 3 closed. 12 of the open ones are past their last day to apply |
| `courses` | 54. 15 have no fee |
| `legacy-content` | 4,651: 1,100 entries and 3,551 old topics |
| `content-pages` | 29: 6 published and 23 drafts |
| `media` | 1,342 |
| `users` | 1 super admin |

The admissions side is almost empty, so changing how it works now is low risk.

**Fix first:** the Site Settings menu field was added to staging with a hand-written SQL file and is not in the Payload migrations. The next generated migration would try to add it again. Phase 1 should start with a baseline migration for it.

## 3. Lists

| Design list | Collection | Notes |
|---|---|---|
| applications | `applications` | Status names change, see section 6 |
| payments | `payments` | D1 |
| enquiries | `enquiries` | |
| courses | `courses` | Status comes from `active` |
| intakes | `intakes` | Status: section 6. Places taken is counted from enrolments |
| enrolments | `enrollments` | "Came from" is `source` |
| students | `students` | Portal column is `access.portalAccess` |
| certificates | `certificates` | |
| resources | `course-resources` | |
| announcements | `announcements` | |
| pages | `content-pages` | 23 drafts are old design mock-ups (`renderMode: prototype`), not only the nine "Admin" ones. The website does not use them. The live schedule, apply and portal pages are in the website code, so editing those drafts does nothing. Hide all 23 |
| articles | `legacy-content` | Leave out `template: topic`. That gives the 1,100 in the design |
| media | `media` | "Used on" is not stored. It has to be looked up |
| testimonials, clients, team | `testimonials`, `clients`, `team-members` | |
| history | none | New |

## 4. Forms

### Application: `applications`

| Design id | Our field | Status | Notes |
|---|---|---|---|
| application.name | `applicantName` | relabel | |
| application.phone | `phone` | exists | D10 |
| application.email | `email` | exists | D10 |
| application.country | `country` | exists | |
| application.org | `organization` | relabel | |
| application.ref | `referralSource` | relabel | Our `reference` is the booking number, not this |
| application.att | `trainees` | relabel | A list with name, email and phone. Email is required, because each person gets an account. Keep the list, not one line of text. `traineeCount` must match it |
| application.intake | `intake` | exists | |
| application.ok | `agreedToPolicies` | relabel | |
| application.pm | `paymentMethod` | relabel | The create hook always sets M-Pesa. It must keep the choice staff make |
| application.code | `mpesaCode` | relabel | |
| application.ps | `paymentStatus` | relabel | |
| application.st | `status` | unsure | D2, D3, D4 |
| application.note | `notes` | exists | |

Kept, but not in the design: `reference`, `traineeCount`, `mpesaSubmittedAt`, `student`, `confirmedBy`, `confirmedAt`, `tumizi`, `emailLog`. Show the booking number and Tumizi's payment details: staff need both.

### Payment: `payments`

| Design id | Our field | Status | Notes |
|---|---|---|---|
| payment.who | `student` | unsure | D1 |
| payment.intake | `intake` | exists | Becomes required to confirm |
| payment.method | `method` | relabel | Confirming always saves M-Pesa today. It must save the real method |
| payment.cur | `currency` | relabel | Free text today. Show as a choice of KES or USD |
| payment.amount | `amount` | exists | Zero is allowed today. PAY-1 needs more than 0 to confirm |
| payment.date | `paidAt` | relabel | |
| payment.code | `mpesaCode` | relabel | Also used for bank references. Unique today: see D1 |
| payment.rec | `receipt` | unsure | D7 |
| payment.note | `notes` | exists | |

Also needed: rejection reason, message sent, rejected by and when, confirmed when. `confirmedBy` exists. `reference` is required and unique, so fill it in automatically.

### Enquiry: `enquiries`

| Design id | Our field | Status | Notes |
|---|---|---|---|
| enquiry.from | `name` | exists | Read only |
| enquiry.org | `organization` | relabel | Read only |
| enquiry.em | `email` | exists | Read only |
| enquiry.ph | `phone` | exists | Read only |
| enquiry.type | `type` | relabel | General, Team training, Site survey |
| enquiry.n | `traineeCount` | relabel | Read only |
| enquiry.msg | `message` | exists | Read only |
| enquiry.st | `status` | relabel | |
| enquiry.loc | `siteLocation` | relabel | Read only |
| enquiry.sv | `servicesWanted` | relabel | Read only |

Kept: `topic`, `emailLog`.

### Course: `courses`

| Design id | Our field | Status | Notes |
|---|---|---|---|
| course.name | `title` | relabel | |
| course.cat | `category` | exists | Same five options |
| course.sum | `summary` | relabel | D11 |
| course.desc | `description` | relabel | D14 |
| course.img | `image` | relabel | Required on a new course today |
| course.fee | `fee` | relabel | |
| course.len | `duration` | relabel | |
| course.mode | `deliveryModes` | relabel | D15. Empty on 40 of 54 courses |
| course.tags | `tags` | exists | |
| course.out | `outcomes` | relabel | A list, shown one per line |
| course.on | `active` | relabel | |
| course.home | `featuredOnHome` | relabel | |
| course.mt | `seo.title` | relabel | The search plugin added a second set, `meta.*`. Merge on screen and use `seo` first, as the website does |
| course.md | `seo.description` | relabel | As above |
| course.mi | `meta.image` | relabel | `seo` has no image on courses |

Kept: `sortOrder`. `slug` is required and not in the design: make it from the name, and never change it afterwards.

### Intake: `intakes`

| Design id | Our field | Status | Notes |
|---|---|---|---|
| intake.course | `courses` | relabel | Allows several. All 59 have exactly one |
| intake.code | `code` | exists | |
| intake.venue | `venue` | exists | |
| intake.partner | `partnerLabel` | relabel | |
| intake.start | `startsAt` | relabel | |
| intake.end | `endsAt` | relabel | D9 |
| intake.close | `registrationDeadline` | relabel | D9. Must stay open to the end of that day, Nairobi time. Check this when building INT-3 |
| intake.hours | `hours` | relabel | |
| intake.len | `duration` | relabel | |
| intake.cur | `currency` | exists | |
| intake.fee | `fee` | exists | D9 |
| intake.seats | `seatLimit` | relabel | D9 |
| intake.taken | `seatsTaken` | exists | Counted, not stored |
| intake.over | `overview` | exists | |
| intake.aud | `audience` | relabel | |
| intake.req | `requirements` | relabel | |
| intake.img | `heroImage` | relabel | |
| intake.plan | `dailyPlan` | relabel | A list with day, date and topic. One line of text would lose the date, so keep the list |
| intake.inc | `included` | relabel | A list with title and description. Same point |
| intake.pol | `bookingPolicies` | relabel | A list, shown one per line |

Kept: `category`, `published`. `name` is required and not in the design: take it from the course. `slug` comes from the class code, which is optional, so fall back to the course and start date. Without a slug the class page has no address.

### Enrolment: `enrollments`

| Design id | Our field | Status | Notes |
|---|---|---|---|
| enrolment.who | `student` | exists | |
| enrolment.intake | `intake` | exists | |
| enrolment.src | `source` | relabel | Online application, Added by staff, Booked in the portal |
| enrolment.st | `status` | relabel | Same five statuses |
| enrolment.tr | `trainer` | exists | |
| enrolment.attn | `attendance` | relabel | D16 |
| enrolment.join | `joiningInstructions` | exists | |
| enrolment.bring | `whatToBring` | exists | |

Kept: `application`.

### Student: `students`

| Design id | Our field | Status | Notes |
|---|---|---|---|
| student.name | `fullName` | exists | |
| student.email | `email` | exists | D10 |
| student.phone | `phone` | exists | |
| student.num | `studentNumber` | exists | |
| student.org | `organization` | relabel | |
| student.country | `country` | exists | |
| student.st | `status` | relabel | `alumni` becomes Past student |
| student.note | `notes` | exists | |
| student.pa | `access.portalAccess` | relabel | `none` becomes Off, `active` becomes On |
| student.exp | `access.accessExpiresAt` | relabel | |
| student.bal | `access.balanceDue` | relabel | |
| student.bk | `access.canBookClasses` | relabel | |
| student.dl | `access.canDownloadCertificates` | relabel | |
| student.cs | `access.courses` | relabel | A second, separate `courses` field is not used for access. Hide it |
| student.ex | `access.extraResources` | relabel | |
| student.an | `access.accessNotes` | relabel | |

Kept: `user`, `accessLog`. Move the old `accessLog` entries into the change history view.

### Certificate: `certificates`

| Design id | Our field | Status | Notes |
|---|---|---|---|
| certificate.name | `student` | exists | |
| certificate.course | `course` | exists | |
| certificate.date | `issuedAt` | relabel | |
| certificate.num | `code` | relabel | Made automatically |
| certificate.file | `certificateFile` | unsure | D8 |
| certificate.st | `status` | relabel | `revoked` becomes Cancelled |

Also needed: a link to the intake, so the class list knows who has one. `/verify` already works and already reports cancelled certificates.

### Resource: `course-resources`, and announcement: `announcements`

| Design id | Our field | Status | Notes |
|---|---|---|---|
| resource.t | `title` | exists | |
| resource.c | `course` | exists | D12 |
| resource.d | `description` | exists | |
| resource.ty | `resourceType` | relabel | |
| resource.f | `file` | exists | Already private |
| resource.l | `externalUrl` | relabel | |
| resource.on | `published` | relabel | |
| announcement.title | `title` | exists | |
| announcement.body | `message` | exists | D11 |
| announcement.to | `audience` | relabel | |
| announcement.which | `intake` or `course` | relabel | Two fields. Show the one that fits the choice above |
| announcement.mail | `notifyByEmail` | relabel | |

An announcement counts as Sent when `published` is on. `postedAt` is its date.

### Page: `content-pages`

| Design id | Our field | Status | Notes |
|---|---|---|---|
| page.t | `title` | relabel | |
| page.nl | `navigationLabel` | relabel | |
| page.u | `slug` | relabel | "Also redirects the old address" is **new** work: see redirects below |
| page.mt | `seo.title` | relabel | Same double set as courses |
| page.md | `seo.description` | relabel | |
| page.mi | `seo.image` | relabel | |

The homepage's eight sections match the design one for one, in the same order: `hero`, `nextIntakes`, `split`, `steps`, `disciplines`, `clientsStrip`, `testimonials`, `ctaBand`. Every section already has a `hidden` switch. The old `hero` and `homeContent` groups are not shown on the website: hide them.

Pages save drafts by themselves every 1.5 seconds. Turn that off (SAVE-6) and keep drafts and old versions.

### Article: `legacy-content`

| Design id | Our field | Status | Notes |
|---|---|---|---|
| article.t | `title` | exists | |
| article.ty | `template` | relabel | "Training session (dated)" becomes Event. Topic is hidden |
| article.in | `excerpt` | exists | |
| article.img | `featuredImage` | relabel | |
| article.b | `body`, or `bodyHtml` for HTML entries | exists | D14 |
| article.dl | `downloads` | exists | Several files, each with a label |
| article.s | `details.startsAt` | relabel | |
| article.e | `details.endsAt` | relabel | |
| article.f | `details.fee` | exists | Text, such as "KES 15,000" |
| article.v | `details.venue` | exists | |
| article.a | `details.address` | exists | |
| article.i | `details.intake` | relabel | |
| article.bd | `badge` | relabel | |
| article.u | `path` | relabel | |
| article.to | `redirectTo` | relabel | Used by 423 entries |
| article.mt | `seo.title` | relabel | |
| article.md | `seo.description` | relabel | |
| article.mi | none | new | The main photo is used today |

Kept: `published`, `publishedAt`, `listing`, `topics`, and the import record. Show the import record to super admins only.

### Testimonial, client and person

| Design id | Our field | Status | Notes |
|---|---|---|---|
| testimonial.q | `quote` | relabel | D11 |
| testimonial.n | `person` | relabel | |
| testimonial.o | `organization` | relabel | |
| testimonial.p | `photo` | exists | |
| testimonial.on | `published` | relabel | |
| client.n | `name` | exists | |
| client.w | `url` | relabel | |
| client.l | `logo` | exists | |
| client.on | `published` | relabel | |
| person.n | `name` | exists | |
| person.r | `role` | exists | |
| person.b | `bio` | relabel | |
| person.p | `photo` | exists | |
| person.on | `published` | relabel | |

Kept on all three: `sortOrder`.

## 5. Website settings and profile

Settings are in the `site-settings` global. The menu, footer lists, social links and some contact details are inside one JSON field, `menuConfiguration`. The Menu, Footer and Social tabs must edit that JSON, not make a second copy.

| Design id | Our field | Status | Notes |
|---|---|---|---|
| details.brand | `brandName` | relabel | |
| details.map | `menuConfiguration.top.map` | relabel | |
| details.addr | `address` | exists | Also in `menuConfiguration.address`, with different wording. Keep one |
| details.em | `contactEmail` | relabel | Also in `menuConfiguration.top.email`. Keep one |
| details.ph | `phone` | relabel | Also in `menuConfiguration.top.phone`. Keep one |
| details.tem | `trainingEmail` | exists | |
| details.tph | `trainingPhone` | exists | |
| menu.bl | `menuConfiguration.cta.label` | relabel | |
| menu.bh | `menuConfiguration.cta.href` | relabel | |
| menu.f1 | `menuConfiguration.nav[].foot` | relabel | First link |
| menu.f1h | `menuConfiguration.nav[].foot` | relabel | |
| menu.f2 | `menuConfiguration.nav[].foot` | relabel | Second link |
| menu.f2h | `menuConfiguration.nav[].foot` | relabel | |
| footer.ft | `footerText` | relabel | |
| footer.cp | `copyrightText` | relabel | |
| footer.c1 | `footerColumns` | relabel | Column "Training". Each link has a name and an address, so show both |
| footer.c2 | `footerColumns` | relabel | Column "Company" |
| footer.c4 | `menuConfiguration.footer` | relabel | |
| footer.c3 | `legalLinks` | relabel | |
| footer.vd | `menuConfiguration.videos` | relabel | |
| footer.fc | `menuConfiguration.products` | relabel | |
| social.ha | `socialHandle` | relabel | |
| social.fb | `menuConfiguration.top.social` | relabel | The old `socialLinks` list is empty and unused. Hide it |
| social.tw | `menuConfiguration.top.social` | relabel | |
| social.ig | `menuConfiguration.top.social` | relabel | |
| social.yt | `menuConfiguration.top.social` | relabel | |
| social.tt | `menuConfiguration.top.social` | relabel | |
| announce.on | `announcementBar.enabled` | relabel | |
| announce.tx | `announcementBar.text` | relabel | |
| announce.ln | `announcementBar.link` | relabel | |
| pay.mt | `paymentInstructions.mpesaType` | relabel | |
| pay.mn | `paymentInstructions.mpesaNumber` | relabel | Still TO CONFIRM |
| pay.ma | `paymentInstructions.mpesaAccountName` | relabel | Still TO CONFIRM |
| pay.mr | `paymentInstructions.accountReferenceHint` | relabel | |
| pay.mh | `paymentInstructions.confirmationWindowHours` | relabel | 24 today. Also the late limit for payments |
| pay.mi | `paymentInstructions.instructionsRichText` | relabel | D14. The website does not show it yet |
| emails.fn | `emailSettings.fromName` | relabel | |
| emails.fe | `emailSettings.fromEmail` | relabel | |
| emails.rt | `emailSettings.replyTo` | relabel | |
| emails.sn | `emailSettings.staffNotificationEmails` | relabel | A list, shown with commas |
| limits.ah | none | new | |
| limits.eh | none | new | |
| search.st | `defaultSeo.title` | relabel | The website does not use these three yet, so changing them does nothing |
| search.sd | `defaultSeo.description` | relabel | As above |
| search.si | `defaultSeo.shareImage` | relabel | As above |
| redirect.rf | `redirects.from` | relabel | The `redirects` collection exists but **the website ignores it**. It has to be connected |
| redirect.rt2 | `redirects.to` | relabel | As above |
| redirect.rn | count of `redirects` | relabel | |
| redirect.rl | count of `legacy-assets` | relabel | 1,347 files |
| me.n | `users.fullName` | exists | |
| me.p | `users.phone` | exists | |
| me.e | `users.email` | relabel | The confirmation email for a change is new |
| me.r | `users.role` | exists | |
| pass.o | none | new | Checked, never stored. The CMS does not ask for the current password today |
| pass.w | `users.password` | exists | D13 |
| pass.d | `users.sessions` | exists | Kept by Payload |
| look.theme | none | new | Kept in the browser today. UI-1 wants it kept for each person: use Payload's preferences, no migration |
| note.n1 | none | new | |
| note.n2 | none | new | |
| note.n3 | none | new | |
| note.n4 | none | new | |

Logos (`logo`, `logoLight`) exist. The profile photo is new.

## 6. Statuses

Keep the stored values and change only the names people see.

| Collection | Stored value | Shown as |
|---|---|---|
| applications | `new` | New |
| | `reviewing` | Reviewing |
| | `awaiting-payment` | Waiting for payment |
| | `payment-submitted` | Payment sent |
| | `confirmed`, `rejected`, `cancelled` | Confirmed, Rejected, Cancelled |
| application payment | `pending`, `paid`, `failed`, `refunded` | Not paid yet, Paid, Failed, Refunded |
| payments | `pending` | To confirm |
| | `confirmed`, `paid` | Confirmed |
| | `rejected`, `failed` | Rejected |
| | `refunded` | Refunded. The design has no such status and no record uses it. Keep it, in grey |
| intakes | `draft` | Draft |
| | `open`, `filling` | Open, then Running and Ended from the dates |
| | `full`, `closed` | Closed, then Running and Ended from the dates |
| enrolments | `pending-payment` | Waiting for payment |
| | the rest | Same names |
| students | `alumni` | Past student |
| certificates | `revoked` | Cancelled |

Running and Ended are worked out from the dates and not stored, so nothing has to run each night to keep them right.

## 7. What has nowhere to be stored

| What | Where I would put it | Phase |
|---|---|---|
| Change history | New `change-history` collection. Written by the server only, with no update or delete route | 2 |
| What each staff member can open | New `sections` field on `users`. `role` stays | 2 |
| Invitations | New `staff-invitations` collection. Reset links last 24 hours, and an invitation needs 7 days | 2 |
| Archived state | New `archivedAt` date on each collection in BIN-1. Not Payload's Trash: see below | 2 |
| Removed staff | A "removed" date on `users`. The account must stay, or old records lose the name of who confirmed them | 2 |
| Rejection reason, message, who and when | New fields on `payments` | 4 |
| Notifications, and who has read them | New `notifications` collection, plus a read marker for each person | 5 |
| Late limits for applications and enquiries | New fields in `site-settings` | 5 |
| Attendance | New `attendance` collection: student, intake, day, Here or Away. One mark for each person each day | 6 |
| Which class a certificate is for | New `intake` field on `certificates` | 6 |
| Email choices and photo for each person | New fields on `users`. The photo must not go in public `media` | 7 |
| Photo when shared, for articles | New `seo.image` on `legacy-content` | 7 |

**Why not Payload's Trash (BIN-5).** Our version has it, but it is the wrong fit. When a record is in Trash, Payload blanks it out wherever another record links to it (`relationshipPopulationPromise.js`). Archiving a student would remove their name from their payments and from `/verify`. Archiving an intake would remove the class from the portal for students already in it. BIN-4 says those must be kept. Our own date avoids this, and also leaves no "delete for good" button to block. Lists and the public website must filter archived records out, and that needs tests.

## 8. How I would build the screens

All of it inside Payload, in the same app. No separate admin.

| Part | How |
|---|---|
| Colours, type, buttons, cards | The design tokens in `custom.scss`, replacing the current theme |
| Side menu, top bar, bell | Custom `Nav` and `header` components |
| Sign-in | Payload's page with our logo, text and styles |
| Every list | One shared list component, set up for each collection |
| Ordinary forms | Payload's own forms, with new tabs, labels and order. This keeps its saving, checking and access rules |
| Save, unsaved changes, error summary | Custom Save button and a shared form wrapper |
| Confirm, reject, copy, archive, Changes | Side column components that call server endpoints |
| Class list and certificates | Custom tab on the intake |
| Dashboard, Reports, Notifications, Staff access, Change history, My profile, Website settings | Custom views |
| Access and money rules | Payload access control, hooks and endpoints, never only the screen |

## 9. Problems found on the way

Not part of the redesign, but they affect it.

1. **Registrar and Finance can delete payments today** through the API. Phase 2 closes this (BIN-3).
2. **New users default to super admin.** Phase 2 changes the default to no access.
3. **The website ignores three things staff can already edit:** redirects, default search text, and the extra M-Pesa instructions.
4. **Staff can confirm a booking into a full class.** Only automatic Tumizi payments check the number of places. Phase 4 should check both.
5. **12 open intakes are past their last day to apply.** The server refuses applications, but they still show as open. INT-3 fixes this.
6. **The automated tests are thin.** The design asks for a test on 33 rules, so each phase includes writing them.
