# Rules

**Test** means the rule needs an automated test on the server or in the browser.

## Needs your attention
- **ATT-1** It holds payments with status To confirm, applications with status New and enquiries with status New. An item leaves only when its status changes. **Test**
- **ATT-2** Time left is the limit minus the time since it arrived. Limits come from settings: payments 24 hours, applications 24, enquiries 48. **Test**
- **ATT-3** No time left: red label "Late by 7 hours" and a red icon. Under 4 hours left: amber label "Due in 3 hours". Otherwise no label.
- **ATT-4** Round down to whole hours. Under 1 hour, say "less than 1 hour". From 48 hours, use days.
- **ATT-5** Order: late, then due soon, then the rest. Late and due soon are sorted by least time left. In the rest, payments come first, then least time left. **Test**
- **ATT-6** Show 5. "See all" shows up to 20. With nothing waiting: "Nothing is waiting. New payments, applications and enquiries will show here."

## Payments
- **PAY-1** Confirm needs a student, an intake, an amount above 0, and a code or reference. Cash needs no code. The button stays off until then, and the server checks again. **Test**
- **PAY-2** Only a super admin can record or confirm a cash payment. This cannot be switched on for anyone else. **Test**
- **PAY-3** Confirming saves who did it and when, by itself. Nobody types this. **Test**
- **PAY-4** Rejecting needs a reason: Not found in our account, Wrong amount, Code already used, or Something else.
- **PAY-5** The reason fills in a message to the student, which staff can change. "Something else" cannot be sent until staff add their own words. Texts are in `fields.json`. Take the phone number from the Training phone setting.
- **PAY-6** On rejecting: status becomes Rejected, the email goes out, the matching application goes back to Waiting for payment, and the reason is saved in the history. **Test**
- **PAY-7** A rejected payment can be put back to To confirm. A confirmed payment can still be rejected.
- **PAY-8** Payments are never deleted. **Test**
- **PAY-9** If the email fails, keep the rejection, tell the staff member, and offer to send it again. (Suggested; not in the design.)
- **PAY-10** Two people cannot confirm the same payment twice. (Suggested; not in the design.) **Test**

## Applications and students
- **APP-1** Confirm place needs an intake, agreement to the booking policies, and payment marked Paid. **Test**
- **APP-2** Confirming emails the student a link to set their portal password.
- **STU-1** Suspending portal access works straight away. **Test**

## Intakes
- **INT-1** Statuses are Draft, Open, Closed, Running and Ended.
- **INT-2** Opening needs a course, start date, fee and number of places. **Test**
- **INT-3** Applications close by themselves after the last day to apply, or when the class is full. **Test**
- **INT-4** The last day cannot be before the first day. The last day to apply cannot be after the first day. **Test**
- **INT-5** Each intake is priced in KES or USD.
- **INT-6** Copy brings across everything except dates, class code, students, payments, attendance and places taken. The copy is a Draft. **Test**
- **INT-7** In the copy dialog, typing the first day fills in the other two dates, using the same gaps as the original class. Staff can change them. The first day must be in the future. **Test**

## Attendance and certificates
- **CLS-1** Training days are Monday to Friday between the first and last day. Show one week at a time, with arrows for longer classes.
- **CLS-2** Each person on each day is Here, Away or not marked. Not marked is different from Away. **Test**
- **CLS-3** Future days cannot be marked. The page opens on today, or on the last day if the class has ended.
- **CLS-4** "Mark everyone here" fills in the chosen day only. Nothing is saved until Save changes.
- **CLS-5** Certificates can be issued from the class list only after the class has ended.
- **CLS-6** People who came every day are ticked already. Staff can tick others. People who have a certificate show Issued and cannot be ticked. **Test**
- **CLS-7** Issuing makes one certificate for each person, each with its own code, and emails it. The code can be checked at `/verify` on the website. **Test**
- **CLS-8** Certificates are never deleted. A cancelled certificate fails the check at `/verify`. **Test**

## Lists
- **LIST-1** Show 10 rows. Offer 10, 25 or 50 when there are more than 10 rows.
- **LIST-2** Search and filters go back to page 1. Filtering and paging happen on the server.
- **LIST-3** Show the first, last, current and nearby pages, with … between.
- **LIST-4** An empty list says what is missing and offers the add button. No match says "Nothing matches. Try a different search or choose All."
- **LIST-5** An Archived filter appears when something is archived.

## Saving
- **SAVE-1** Save changes is off until something changes.
- **SAVE-2** Check on save. Show a summary at the top, "Fix 3 things before saving", with a link to each field, and a message under each field. Move focus to the first one, changing tab if needed. **Test**
- **SAVE-3** A field's error goes away when it is edited.
- **SAVE-4** Leaving with unsaved changes asks: Save and leave, Leave without saving, or Stay here. Closing the browser tab warns too.
- **SAVE-5** Dates are shown as 4 Jan 2027. A date picker is fine, but keep that format. Never show 01/04/2027.
- **SAVE-6** If autosave is on for a collection, turn it off or make it save drafts only. Autosave and SAVE-1 to SAVE-4 do not work together.

## Archive and delete
- **BIN-1** Archived, never deleted: applications, enquiries, enrolments, students, intakes, courses, pages. The Home page cannot be archived. **Test**
- **BIN-2** Deleted for good after a warning: articles, resources, announcements, testimonials, clients, team profiles.
- **BIN-3** Neither: payments and certificates. **Test**
- **BIN-4** Archiving a student stops their portal access. Archiving a course or page takes it off the website. Archiving an intake also stops applications. The exact effects are in `fields.json`. **Test**
- **BIN-5** Payload has a soft delete feature called Trash in newer versions. Check whether yours has it before building your own.

## Staff access
- **STAFF-1** Two levels: super admin, and office staff. Super admins can use everything.
- **STAFF-2** Roles (Registrar, Finance, Editor) are starting points. Ticks for each person decide what they can open. Changing a tick makes the role "Custom".
- **STAFF-3** People see only the menu links, tasks, notifications and reports for sections they can open. The server refuses the rest. **Test**
- **STAFF-4** Website settings, Staff access, Change history and cash payments are for super admins only. **Test**
- **STAFF-5** An invitation needs a name, an email that is not already used, and a role. The link works for 7 days and once only. It can be sent again or cancelled. **Test**
- **STAFF-6** Removing someone signs them out at once and keeps their history. The last super admin cannot be removed. **Test**

## Change history
- **LOG-1** The server records every create, change, status change, email, archive, delete, invitation and permission change: what, who, when, section, record, and old and new values. **Test**
- **LOG-2** Nobody can change or delete it, super admins included. There is no edit or delete route. **Test**
- **LOG-3** Never record passwords, tokens or codes from sign-in links. **Test**
- **LOG-4** Each record shows its own changes, newest first.
- **LOG-5** Short values show as "Fee: 40,000 to 42,000". Long text shows as "Message changed".

## Reports
- **REP-1** Never add KES and USD together. **Test**
- **REP-2** Income counts confirmed payments only. **Test**
- **REP-3** Periods are This month, Last 3 months and Last 6 months, and include the current month. The chart always shows 6 months, with the chosen ones in `--acc` and the rest in `--rest`.
- **REP-4** Class places counts Open intakes only. "Closing next" lists the classes with the nearest last day to apply.
- **REP-5** Applications shows how many applied, sent payment and got a place, and how they heard about Kenvision.
- **REP-6** "Download as spreadsheet" downloads the table on the screen, for the chosen period. CSV is enough.

## Menu, theme and photo
- **UI-1** The CMS remembers which menu groups each person closed, and their light or dark choice.
- **UI-2** A closed group shows the total waiting inside it. If it holds the current page, its heading is `--acc` and bold.
- **UI-3** Profile photos are JPG or PNG, up to 5 MB. Without one, show initials.
