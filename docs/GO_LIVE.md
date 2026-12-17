# Going live

The site at staging.kenvisiontechniks.com **is** the site going live. Its content, bookings and CMS accounts stay where they are; only the addresses change. Edits made in its CMS now are real edits.

`/usr/local/sbin/kenvision-go-live` on the server (source: `deploy/client/go-live.sh`) has three commands:

| Command | What it does |
| --- | --- |
| `kenvision-go-live check` | Reads only. Lists what is ready and what is not. |
| `kenvision-go-live switch` | Takes a backup, builds with the live addresses, turns on email, allows search engines, points Nginx at this site. Puts everything back if a step fails. |
| `kenvision-go-live rollback` | Restores the settings, images and Nginx files from before the switch. Never touches the database. |

## Steps

1. **Separate email from the website (DNS, at the domain host).** Incoming email is delivered to `kenvisiontechniks.com` itself, and `mail` is an alias of it, so moving the website would stop incoming email.
   - Replace the `mail` CNAME with an A record: `mail` → `169.255.59.76`
   - Change the MX record to `mail.kenvisiontechniks.com`
   - Leave SPF, DKIM, DMARC and everything else alone. Send a message in and out to confirm, and allow four hours for old answers to expire.
2. Run `kenvision-go-live check`. Every line should say ok.
3. Run `kenvision-go-live switch` (about 10 minutes). Visitors still see the old website.
4. Change the A record of `kenvisiontechniks.com` from `169.255.59.76` to `77.216.226.65`. `www` follows it. Change nothing else.
5. Open the site, send a test enquiry, and make one small real booking and payment: check the M-Pesa receipt, the Tumizi wallet, the confirmed booking in the CMS, the staff email and the student invitation.
6. Submit `https://kenvisiontechniks.com/sitemap.xml` in Google Search Console.

To go back, change the A record back to `169.255.59.76`. The old website is not touched by any of this.

## Bookings

`apps-cms/src/prepare-launch.ts` creates an intake for each upcoming event that has a single KES price and links the two, so the event page shows **Apply for this session**. It can be run again after new events are added: it only fills blanks, skips events that already have an intake, and reports events whose price differs from an intake on the same day. Without `--apply` it only reports.

New intakes use the event's own dates, hours, venue and fee. Two values are conventions taken from the existing schedule and can be edited on each intake in the CMS: places (5, 10 for fibre optics, 20 at Sunstar Hotel) and closing date (end of the day, five days before the start; the day before for classes starting sooner).

USD events are not bookable online because M-Pesa collections are KES only. Visitors can apply for the USD intakes on the schedule, and the training team arranges payment.
