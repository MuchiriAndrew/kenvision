# Screens

Columns, fields, options and help text for every screen are in `fields.json`. Pictures are listed in `../screens/INDEX.md`.

## Menu

| Group | Links, in order |
|---|---|
| No heading | Dashboard, Reports |
| Admissions | Applications, Payments, Enquiries |
| Training | Courses, Intakes, Enrolments, Students, Certificates, Resources, Announcements |
| Website | Pages, Articles, Media, Testimonials, Clients, Team |
| Admin | Website settings, Staff access, Change history |

The logo is at the top left and goes to the dashboard. Log out is at the bottom. The top bar has View website, notifications, the light and dark button, and My profile.

## Dashboard
- Four totals: Payments to confirm, New applications, New enquiries, Confirmed this month. The first three open their list already filtered. The last opens Reports.
- Needs your attention: see rules ATT-1 to ATT-6.
- Next intakes: the 5 open classes that start soonest, with places taken.
- Quick actions: Record a payment, Add an intake, Issue a certificate, Write an announcement, Edit the homepage.

## Every list
Title, one line of explanation, an add button, search, filter buttons, the table, then page numbers. The first column is a link that opens the record. The last column is a status label. See LIST-1 to LIST-5.

## Every form
- "Back to …" above the title, and Save changes at the top right.
- Tabs when there is more than one group of fields. The most important tab is first.
- On an existing record, a side column holds the main action, "Changes" (its history), and archive or delete.

| Form | Tabs | Main action |
|---|---|---|
| Application | Applicant, Class and payment, Progress | Confirm place |
| Payment | One page | Confirm payment, Reject payment |
| Enquiry | One page. The sender's details are read only | Reply by email |
| Course | About the course, Fee and format, What students learn, Show on website | |
| Intake | Dates and places, Class list, Class page, Daily plan and policies | Open or close applications, Copy this intake |
| Enrolment | Place, Joining details | |
| Student | Details, Portal access | Resend password email, Suspend portal access |
| Certificate | One page | Issue certificate, or email it |
| Resource, Announcement | One page | |
| Page | Sections, Address and search | |
| Article | Content, Dates and booking, Address and search | |

Class list does not appear on a new or draft intake.

## Page editor
Each page is a list of its real sections, in order. Each section can be edited, moved up or down, or hidden, and new ones can be added.

## Website settings
Eleven tabs: Website details, Menu, Footer, Social, Banner, Payments, Emails, Time limits, Search, Redirects, Code.
- **Menu** edits the website menu without code. Items have a name and a link, on three levels. They can be added, moved up or down within their level, and removed.
- **Payments** shows a "To do" label while the M-Pesa number or account name still says TO CONFIRM.
- **Code** is for the super admin only, and shows the same menu as JSON. The two must always match.

## Reports
Tabs: Income, Class places, Applications, Students, Enquiries. See REP-1 to REP-6.

## Notifications
A bell with the unread count, and a page grouped into Today, Yesterday and Earlier. A notification records something that happened. A task on the dashboard is work still to do. Reading a notification does not finish the task.

## My profile
My details (with photo), Password, Appearance, Notifications.

## Staff access
A list of people on the left. On the right are the role and a tick for each section. See STAFF-1 to STAFF-6.
