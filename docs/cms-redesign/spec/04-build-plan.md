# Build plan

One phase, one branch, one pull request. Do not start a phase until the one before it is checked by a person.

## Phase 0: look and map. No code
- Note the Payload version, database, hosting, and how emails are sent now.
- List every collection and global with its fields.
- Write `field-map.md`: each id in `fields.json`, the existing Payload field, and "exists", "relabel", "new" or "unsure".
- List what has nowhere to be stored yet. Expect at least: rejection reason, attendance, notifications and who has read them, time limits, section permissions for each person, invitations, change history, and archived state.
- Say how you would build the screens: which ones with Payload's own custom components, and which as custom views.

**Done when** a person has read the map and agreed it.

## Phase 1: the frame
Theme, logo, side menu, top bar, sign-in page, light and dark.
Screens 01, 02 (frame only), 03. Rules UI-1, UI-2.

- [ ] Both themes match the pictures, and the choice is remembered.
- [ ] The menu works at 390px and with a keyboard.
- [ ] Every existing page still opens.

## Phase 2: safety first
Staff access, change history, archive and delete. This comes early so that later work is recorded and protected.
Screens 28-student-archive, 43-article-delete, 52, 53. Rules STAFF, LOG, BIN.

- [ ] An office staff account gets a refusal from the API, not just a hidden link.
- [ ] Changing a record adds a history entry with the old and new values.
- [ ] No API route can change the history, or delete a payment or certificate.

## Phase 3: lists and forms
All lists and forms, with new labels, order, tabs, checks and dates.
Screens 10 to 45, except the special ones below. Rules LIST, SAVE.

- [ ] Labels and help text match `fields.json`.
- [ ] Saving with mistakes shows the summary and moves to the first field.
- [ ] Leaving unsaved work asks first.
- [ ] Old records open and save without losing data.

## Phase 4: payments and applications
Screens 11 to 14. Rules PAY, APP, STU.

- [ ] A payment without a code cannot be confirmed, from the screen or the API.
- [ ] A Finance user cannot accept cash.
- [ ] Rejecting sends the email and moves the application back.

## Phase 5: dashboard and notifications
Screens 02, 04. Rules ATT.

- [ ] Order and labels are right for late, due soon and normal items. Test with fixed times.
- [ ] Two people with different sections see different tasks.

## Phase 6: classes
Copying, class list, attendance, certificates.
Screens 23-intake-copy, 24. Rules INT, CLS.

- [ ] A copy of an 11-week class gets the right dates.
- [ ] Attendance can be marked on a phone.
- [ ] Two certificates issued together have different codes, and both pass at `/verify`.

## Phase 7: settings, menu and pages
Screens 41, 50, 51. Rule UI-3.

- [ ] Changing the menu in the Menu tab changes the website, and the Code tab matches.
- [ ] The website still shows its current menu, footer and contacts after the change.

## Phase 8: reports
Screens 05. Rules REP.

- [ ] Totals match a hand count on staging.
- [ ] KES and USD stay apart, on the screen and in the download.

## Phase 9: last check
- [ ] Every rule marked Test has a passing test.
- [ ] Every screen checked in light, dark and at 390px, with a keyboard.
- [ ] `05-open-questions.md` answered by Kenvision.
- [ ] `06-content-fixes.md` done, with a person approving each one.
- [ ] Office staff have tried it on staging before it goes live.
