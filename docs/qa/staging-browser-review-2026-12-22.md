# Staging browser review — 22 December 2026

Reviewed the live staging site through the shared browser at desktop and 390px mobile widths.

Desktop: home, services, about, corporate, contact, training schedule, library, KES 1 test application and login. Mobile: home, services, contact, schedule, fibre-optic intake, test application, library, imported Products listing, policies and imported fibre-optic event/course outline.

The checked routes loaded without an error page. Measured layouts had no horizontal overflow and no broken loaded images. Inspected homepage and mobile imported-event screenshots; titles, photos and content were legible. The fibre-optic event's Apply button has white text on a blue background. Mobile navigation opens and shows the expected links without overflow. The test application displays KES 1 and the expected fields. No application was submitted and no M-Pesa prompt was initiated during this review.

Added a CMS-managed “Courses, articles & downloads” footer link to `/library`, making imported content discoverable from the main site. Backed up the staging database before this settings change.

Limits: this was a representative browser review, not an exhaustive visual inspection of all imported routes, authenticated portal states, email delivery or completed payments. USD programmes remain dependent on the client's payment decision. The KES 1 test intake is still available for the user to complete the real payment check; remove it before public launch. The library contains historical events intentionally, while the schedule lists upcoming bookable intakes.
