# Kenvision CMS guide

This is the staff guide to the Kenvision CMS, the private area where you run the website, bookings, payments, students and certificates.

You do not need to read it from start to finish. Find your task in [I want to…](#i-want-to) and follow the link.

Written for the redesigned CMS, 23 December 2026.

## Contents

1. [Signing in](#1-signing-in)
2. [I want to…](#i-want-to)
3. [Finding your way around](#3-finding-your-way-around)
4. [Five things to know first](#4-five-things-to-know-first)
5. [Courses and intakes](#5-courses-and-intakes)
6. [Bookings and payments](#6-bookings-and-payments)
7. [Students](#7-students)
8. [Attendance and certificates](#8-attendance-and-certificates)
9. [Resources and announcements](#9-resources-and-announcements)
10. [Enquiries](#10-enquiries)
11. [Articles, course pages, events and downloads](#11-articles-course-pages-events-and-downloads)
12. [The main pages](#12-the-main-pages)
13. [Photos and files](#13-photos-and-files)
14. [Website settings](#14-website-settings)
15. [Reports](#15-reports)
16. [Staff access](#16-staff-access)
17. [When something is not working](#17-when-something-is-not-working)
18. [When to call the developer](#18-when-to-call-the-developer)
19. [Regular checks](#19-regular-checks)
20. [What the words mean](#20-what-the-words-mean)

---

## 1. Signing in

| | Until launch | After launch |
| --- | --- | --- |
| **CMS (staff)** | https://staging-cms.kenvisiontechniks.com/admin | https://cms.kenvisiontechniks.com/admin |
| **Website** | https://staging.kenvisiontechniks.com | https://kenvisiontechniks.com |
| **Student sign-in** | https://staging.kenvisiontechniks.com/login | https://kenvisiontechniks.com/login |

> **Before launch, use only the staging address.** The site on staging is the one that will go live, and its content moves with it. Work done at the `cms.` address before then will not appear on the new website.

1. Enter your email and password. You stay signed in for up to 8 hours.
2. To sign out, choose **Log out** at the bottom of the menu.
3. Forgotten your password? Choose **Forgot your password?** on the sign-in page. If no email comes, ask a super admin.

Five wrong passwords lock the account for 15 minutes.

**My profile**, at the top right, is your own account: your name, photo, password, light or dark colours, and which emails you get. Changing your sign-in email sends a link to the new address first. Changing your password signs you out everywhere else.

---

## I want to…

### Training and admissions

| I want to… | Go to | Steps |
| --- | --- | --- |
| See what needs doing today | Dashboard | [3](#3-finding-your-way-around) |
| Add a class people can book | Intakes | [5](#add-a-class) |
| Run the same class again | Intakes | [5](#run-a-class-again) |
| Open or stop applications | Intakes | [5](#open-or-close-applications) |
| Check and confirm a payment | Payments | [6](#check-a-payment) |
| Take cash or a bank transfer | Payments | [6](#record-a-payment-yourself) |
| Book a group | Applications | [6](#group-bookings) |
| Send a student a new password email | Students | [7](#a-student-cannot-sign-in) |
| Mark who came to class | Intakes → Class list | [8](#mark-attendance) |
| Issue certificates | Intakes → Class list | [8](#issue-certificates) |
| Share notes with students | Resources | [9](#share-class-materials) |
| Send students a message | Announcements | [9](#send-an-announcement) |
| Answer a message from the website | Enquiries | [10](#10-enquiries) |

### Website

| I want to… | Go to | Steps |
| --- | --- | --- |
| Change Home, About, Services or another main page | Pages | [12](#12-the-main-pages) |
| Write an article | Articles | [11](#write-an-article) |
| Change a course page or event from the old website | Articles | [11](#find-and-edit-an-existing-page) |
| Add a file for visitors to download | Articles | [11](#add-a-public-download) |
| Send an old address to a new page | Website settings → Redirects | [14](#redirects) |
| Change the menu, footer, logo, phone or email | Website settings | [14](#14-website-settings) |
| Show a notice across the top of the site | Website settings → Banner | [14](#14-website-settings) |
| Add a client, testimonial or team member | Clients, Testimonials, Team | [12](#clients-testimonials-and-team) |
| Add or replace a photo | Media | [13](#13-photos-and-files) |
| Add a member of staff | Staff access | [16](#16-staff-access) |

---

## 3. Finding your way around

The **Dashboard** shows how much is waiting, a list called **Needs your attention** with the most urgent first, the next intakes, and shortcuts.

The menu on the left holds everything else. **You see only the parts you have been given.** A number beside a name is how many records are waiting for someone. Choose a heading to fold it away.

| Heading | What is there |
| --- | --- |
| (top) | Dashboard, Reports |
| **Admissions** | Applications, Payments, Enquiries |
| **Training** | Courses, Intakes, Enrolments, Students, Certificates, Resources, Announcements |
| **Website** | Pages, Articles, Media, Testimonials, Clients, Team |
| **Admin** (super admins) | Website settings, Staff access, Change history |

At the top right: the bell shows news, the sun or moon changes the colours, and your picture opens My profile.

**In any list,** use the search box, or the buttons under it to see one kind only, such as **To confirm**.

**In any record:**

- **Save changes** turns on once you change something. Nothing saves by itself.
- A star marks a field that is needed. If something is wrong, a list at the top says what to fix. Choose a line to go to it.
- The column on the right holds the main action, such as **Confirm payment**, and the **Changes** made so far, with who and when.
- If you leave without saving, you are asked first.

---

## 4. Five things to know first

**1. Saving changes the website.** There is no second step for records already on the website. Allow up to five minutes, then refresh the page. A new **page** is a draft until you choose **Put on the website**, and an intake is a draft until you choose **Open applications**.

**2. A class can appear in two places.** The **intake** is what people book and pay for, listed at `/schedule`. Some classes also have an **event** page from the old website, listed at `/events/`. They do not copy from each other, so change a date or price in both. The amount charged is always the one on the intake.

**3. Photos in Media are public.** Class notes and certificates are private, and you add them on the resource or certificate itself.

**4. Money and places go together.** Confirming a payment gives the student their place, their sign-in and their welcome email. Rejecting it takes the place back.

**5. Archive, do not worry.** Most records are **archived**, not deleted: they leave the list and the website, and you can bring them back from the **Archived** button in the list. Articles, resources, announcements, photos, testimonials, clients and team members can be **deleted, which is for good**. Payments and certificates can be neither.

---

## 5. Courses and intakes

A **course** is something Kenvision teaches. An **intake** is one class of it, with dates, a fee and a number of places.

### Add a class

1. If it is a new subject, add it in **Courses** first: name, category and a short summary.
2. Go to **Intakes → Add an intake**.
3. Choose the **Course**. The class takes its name and photo from it.
4. Fill in the class code, venue, dates, **Last day to apply**, fee, currency and **Number of places**. Write dates like `4 Jan 2027`.
5. Under **Class page** and **Daily plan and policies**, add what students should read. These are optional.
6. **Save changes**. The class is a draft and nobody can see it yet.
7. Choose **Open applications** on the right. It turns on when the list above it is all ticked.

Fees in USD cannot be paid online. The student applies, you arrange the payment, then you [record it](#record-a-payment-yourself).

### What the status means

You do not set this. It follows from the dates, the places and the buttons.

| Status | Meaning |
| --- | --- |
| Draft | Only staff can see it |
| Open | People can apply |
| Closed | Shown on the website, but not taking applications. It is full, the last day to apply has passed, or staff closed it |
| Running | Between the first and last day |
| Ended | Finished |

The last day to apply counts until midnight in Nairobi.

### Open or close applications

Use **Open applications** and **Close applications** on the right of the intake. To take the class off the website completely, choose **Archive this intake**. Students already in the class keep their place.

### Run a class again

1. Open the last one and choose **Copy this intake**.
2. Type the new first day. The other dates are worked out for you, and you can change them.
3. Choose **Make the copy**, check it, then **Open applications**.

The fee, places and daily plan come across. Students and payments do not.

### If a date or price changes

Change it on the intake, and on its event page in [Articles](#11-articles-course-pages-events-and-downloads) if it has one. Then tell the students with an [announcement](#send-an-announcement). They are not told automatically. Payments already made do not change.

---

## 6. Bookings and payments

### What normally happens

1. Someone applies on the website. An **application** appears as New.
2. They pay by M-Pesa. If the payment matches, everything is confirmed **by itself**: the payment, the place, the student's sign-in and the welcome email.
3. If it does not match, or they typed in a code, a payment appears as **To confirm**, and it is on your dashboard.

### Check a payment

1. Open it from the dashboard or **Payments → To confirm**.
2. **Find the money in the M-Pesa or bank statement.** A code typed by a student is not proof. Check that the amount and the code match.
3. Choose **Confirm payment**. Your name and the time are saved with it.

If the class filled up in the meantime, the payment is still confirmed and you are told that the place is not. Speak to the student about another class.

**If you cannot find it, choose Reject payment:** pick the reason, read the message, change it if you need to, then **Reject and send**. The student gets that message by email.

**If you made a mistake:** a confirmed payment can be rejected, which takes the place back. A rejected one has **Check it again**, which puts it back in the list.

If staff recorded the payment and the student has since moved to another class, rejecting it cannot find the new place. Cancel that [enrolment](#move-or-cancel-a-place) yourself.

The same code cannot be used on two payments, unless the first was rejected.

### Record a payment yourself

For cash, a bank transfer, a card, or someone who walks in.

1. Look for them in **Students**. If they are not there, choose **Add a student**. If they applied on the website, **use the same email**, so the payment joins their application.
2. Go to **Payments → Record a payment**, and choose the student and the intake. The fee fills in for you.
3. Choose how they paid, the date, and the bank reference if there is one. **Save changes**.
4. Choose **Confirm payment**. They get their place and an email with a link to set a password.

> **Only a super admin can record or confirm cash.**

A student's email cannot be the same as a staff member's.

### Give a place

On an application, **Confirm place** turns on when an intake is chosen, the policies are agreed and the payment is received. You usually do not need it: confirming the payment does this too.

### Turn down an application

Setting an application's status to **Rejected** does not email the person. Write to them yourself. If there is a payment to turn down, use **Reject payment** instead, which does send a message.

### Group bookings

One person can book several places, but the website does not ask for the other names.

1. Ask the person who booked for each trainee's name and email.
2. Open the application and use **Add Person** for each. **Do not add the person who booked.** They are always counted.
3. Confirm the payment. Everyone gets their own place and sign-in.

For example, a booking for 5 people needs 4 names added.

### Refunds

Money is not sent back from the CMS. Return it through M-Pesa or the bank, then open the payment, choose **Reject payment** and say what happened in the message. That takes the place back and keeps the record.

### Change history

Every confirmed, rejected or changed payment is kept with who did it and when. Nobody can edit or delete this list, not even a super admin.

---

## 7. Students

A student record is made for you when a booking is confirmed.

On the **Portal access** tab:

| Field | What it does |
| --- | --- |
| Portal access | On lets them in. Off and Suspended keep them out |
| Access ends on | Leave empty for no end date |
| Balance to pay | Shown in their portal. You keep it up to date |
| Courses they can open | **Decides which resources they see** |
| Extra resources | Single items from other courses |
| Can book classes, Can download certificates | What they can do in the portal |

### A student cannot sign in

1. Check the email on their record. If you correct it, their sign-in changes to the new email too.
2. Check **Portal access** is On and **Access ends on** has not passed.
3. Choose **Resend password email**. The link works once, for 24 hours.
4. If you see **Email them a sign-in** instead, they never had one. Choose it. They need a place in a class first.

**Suspend portal access** stops them straight away. **Give portal access back** undoes it. Their records are kept.

### Move or cancel a place

**Enrolments** shows who is in which class.

- **Move:** open the enrolment, choose the new intake and save. If it is a different course, also change **Courses they can open** on the student.
- **Cancel:** set the status to **Cancelled**. The place is free again.
- **Archiving:** cancel the enrolment before you archive it. An archived one still holds its place.
- **One place each:** a student can be enrolled in a class only once.
- **Joining details:** the trainer, joining instructions and what to bring all show in the student's portal.

---

## 8. Attendance and certificates

### Mark attendance

1. Open the intake and choose **Class list**.
2. Choose the day. Days in the future are off, and weekends are not shown.
3. Choose **Here** or **Away** for each person, or **Mark everyone here** and change the few who are not.
4. **Save changes.** Nothing is kept until you do.

### Issue certificates

On the same tab, once the class has ended:

1. People who came every day are ticked for you. Check the others before you tick them.
2. Choose **Issue certificates**, then **Issue and email**.

Each person gets a certificate file with its own code and QR code, made for you, and an email. To issue one by itself, use **Certificates → Issue a certificate**. To use your own PDF, choose it in **Certificate file**.

Anyone can check a code at `/verify` on the website.

**To correct one,** change the student, course or date and save. A new file is made with the right details. If you chose your own PDF, it is kept, so replace it yourself.

**To cancel one,** set its status to **Cancelled**. It then fails the check on the website. Certificates cannot be deleted.

---

## 9. Resources and announcements

### Share class materials

1. **Resources → Add a resource.** Add a title and choose the course.
2. Choose a file, or paste a link for a video or website.
3. Tick **Show in the student portal** and save.

Students with that course in **Courses they can open** will see it.

### Send an announcement

1. **Announcements → Write an announcement.** Write the title and message, and choose who gets it.
2. Tick **Also send by email** if you want it emailed too.
3. **Save changes.** It is still a draft.
4. Choose **Send announcement**, check who it goes to, then **Send**.

Emails cannot be taken back. Later corrections show in the portal but are not emailed again. If you tick **Also send by email** on one that was sent without it, saving emails it then.

---

## 10. Enquiries

Messages from the contact, team training and site survey forms. Open one, choose **Reply by email**, then set the status to **In progress** or **Closed** so others know it is handled.

---

## 11. Articles, course pages, events and downloads

**Articles** holds everything from the old website, and is where you write new articles. The **Type** decides where it is listed:

| Type | Used for | Listed at |
| --- | --- | --- |
| Article | Blog posts | `/blog/` |
| Course | Course pages with a price | `/products/` |
| Event | A session with dates | `/events/` |
| Download | Leaflets and forms | `/user-services/` |
| Page | Information pages | Through menus and links |

### Find and edit an existing page

1. Open it on the website and look at its address, for example `/training-programs/`.
2. Search **Articles** for part of the title.
3. Open it, change it and save. Compare the address on the **Address and search** tab if several have the same title.

If you cannot find it, it is one of the [main pages](#12-the-main-pages) or an [intake](#5-courses-and-intakes).

> The old shop had near-copies of many courses, and the website lists one of each. If your change does not show on `/products/`, search the title and check the others.

### Write an article

1. **Articles → Write an article.** Add the title and choose the type **Article**.
2. Add a **Short introduction** and a **Main photo**, then write the content. Type `/` for headings, lists, tables, photos and videos.
3. On **Address and search**, write the address, starting with `/`, in small letters with dashes.
4. Tick **Show on the website** and save. Open the address to check it.

### Events and course pages

The dates, fee and venue are on **Dates and booking**. Write the fee as it should appear, for example `KES 15,000`. **Linked intake** sends the book button to that class. Without it, visitors are sent to the contact form.

### Add a public download

Write an article, choose the type **Download**, add the file and tick **Show on the website**. Everyone can open it, so never put paid course notes here.

### Send visitors to another page

On **Address and search**, fill in **Send visitors to another page**. This is better than deleting a page whose link has been shared.

If you change an article's address, the old one stops working. Add a [redirect](#redirects) from it. Main pages do this for you, articles do not.

---

## 12. The main pages

Home, About, Services, Corporate, Contact and Policies are in **Pages**. Each is made of sections.

| To… | Do this |
| --- | --- |
| Change words or a photo | Open the section and type |
| Move a section | Use the arrows, or drag it |
| Hide a section | Untick **Show this section** |
| Add one | **Add a section** at the bottom |

**Save changes** puts it on the website. For a page that is not on the website yet, choose **Put on the website**.

If you change the address of a page, the old address keeps working and leads to the new one. The Home page cannot be archived and keeps its address.

**Next intakes**, **Clients**, **Testimonials** and **Team** sections fill themselves from those lists.

### Clients, testimonials and team

These lists are **empty today**, so those parts of the website are hidden. Each appears once you add one and tick **Show on the website**. Use only names, photos and quotes you have permission to publish.

A new page does not add itself to the menu. See [Website settings](#14-website-settings).

---

## 13. Photos and files

- **Add a photo:** choose **Choose a file** on any photo field, or go to **Media → Upload a photo**. **Pick one already uploaded** uses one you have.
- **Describe the photo** is needed. Say what it shows, for example "Trainee wiring a CCTV camera". It is read out to people who cannot see it.
- **Media** shows where each photo is used. Only a super admin can delete one.
- **Good sizes:** at least 1600 pixels wide for banners and 800 for cards. Put long videos on YouTube.

---

## 14. Website settings

Super admins only. Each save changes the whole website.

| Tab | What it holds |
| --- | --- |
| Website details | Name, address, map, email, phone and logos |
| Menu | The website menu, on three levels, and the blue button |
| Footer | Footer text and links. Write each as `Name \| /page` |
| Social | Social media links |
| Banner | A notice across the top of the site |
| Payments | The M-Pesa number, account name and instructions |
| Emails | Who emails come from, and which staff are told about news |
| Time limits | How many hours before something is late on the dashboard |
| Search | The title and photo used when a page has none of its own |
| Redirects | Old addresses and where they lead |
| Code | The menu as code, for a developer |

**Menu:** open an item to change what is under it. Use the arrows to move it. The link is a page address such as `/services`, or a whole web address.

**Payments shows "To do"** until the real M-Pesa number and account name replace "TO CONFIRM". Online payments do not use them, but they are shown to customers if online payment is switched off.

### Redirects

Write the old address and the page it should open. Old addresses start with `/`.

---

## 15. Reports

**Reports** shows income, class places, applications, students and enquiries for this month, or the last 3 or 6 months. **KES and USD are never added together**, and income counts confirmed payments only. **Download as spreadsheet** saves the table on the screen.

---

## 16. Staff access

Super admins only.

**Add someone:** choose **Add a staff member**, write their name and work email, and choose what they do. They get an email with a link to set their own password, which works for 7 days. You can send it again or cancel it.

**Change what they can open:** choose the person, start from a role, then tick or untick anything.

| Role | Starts with |
| --- | --- |
| Super admin | Everything, and the only one with cash, settings, staff and history |
| Registrar | Applications, enquiries, courses and intakes, students, certificates, announcements, resources |
| Finance | Applications, payments, reports |
| Editor | Enquiries, website content |

**Someone has left:** choose **Remove from the CMS** the same day. They are signed out straight away, and what they did stays in the change history.

Give each person their own account, and keep at least two super admins.

---

## 17. When something is not working

| Problem | Check |
| --- | --- |
| **My change is not on the website** | Did you save? Is it shown on the website, and not archived? Wait five minutes and refresh |
| **A class is not on `/schedule`** | It may still be a draft, archived, or already started |
| **People cannot apply** | Look at the status. The last day to apply may have passed, or it may be full |
| **The price is wrong on one page** | Change both the intake and its event page |
| **A customer paid but is not confirmed** | Look in **Payments → To confirm**. If it is not there, ask for the M-Pesa message and check the statement |
| **Confirm payment is greyed out** | Save first, and see which line in the list above it is not ticked. For cash, ask a super admin |
| **"Another payment already uses this code"** | Search for the code in Payments |
| **"This student is already enrolled in this class"** | Open the enrolment they have and change that one |
| **"Another account already uses this email"** | Search Students for that email. It may also belong to a member of staff |
| **"This booking is for 5 people…"** | Add the other names under **People attending** |
| **A student got no email** | Look at **Changes** on the record. Ask them to check spam, then send it again |
| **A student cannot see materials** | The resource must be shown in the portal, and its course must be in **Courses they can open** |
| **A menu item in this guide is missing** | You have not been given that part. Ask a super admin |

> **Before launch, no emails are sent.** Students will not receive password links and staff will not receive alerts until the site goes live with email switched on.

---

## 18. When to call the developer

- A page shows an error, or the website or CMS will not open.
- Emails do not arrive after launch.
- Customers say a payment went through but it appears nowhere.
- Something important was deleted by mistake. A backup is taken every night and kept for 14 days, so **call quickly**.
- You want to change page design, form questions, the homepage video or how payments work.

Give the **web address**, the **time**, **what you clicked** and a **screenshot**. For a booking, include its `KV-` number. Never send passwords in a chat or email.

---

## 19. Regular checks

**Every day:** clear **Needs your attention**. During a class, mark attendance.

**Every week:** check that next month's intakes have the right dates, fees and places.

**After each class:** issue certificates.

**Every month:** compare **Reports → Income** with the M-Pesa and bank statements. Add new intakes.

**Every year:** update the year in the menu and copyright line, and review who has access.

---

## 20. What the words mean

| Word | Meaning |
| --- | --- |
| Application | Someone asking to join a class |
| Archive | Take off the list and the website, but keep |
| Certificate code | The code anyone can check at `/verify` |
| Course | Something Kenvision teaches |
| Draft | Saved, but only staff can see it |
| Enquiry | A message from a website form |
| Enrolment | One student's place in one class |
| Intake | One class of a course, with dates, a fee and places |
| Portal | The private area where students sign in |
| Redirect | An old address that leads to a new page |
| Resource | A document, video or link for students on a course |
| Staging | The private copy of the site used before launch |
