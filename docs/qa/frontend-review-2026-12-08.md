# Frontend review — 8 December 2026

Reviewed the public site and local fixes in the shared browser. Its desktop resize failed twice (“The desktop did not draw the page at the new size”), so automated Chrome supplied the actual 320–1440 px coverage. Earlier shared-browser requested desktop sizes were not treated as verified desktop widths.

Changes:

- Replaced the default favicon with a blue/red wheel mark inspired by the supplied KenVision logo. SVG, multi-resolution ICO and Apple touch PNG are generated from the SVG using `scripts/generate-favicon.mjs` and linked in the app head.
- Replaced the homepage text-heavy video button with a 44 px circular icon control, accessible dynamic label, hover/focus states and keyboard activation. Preserved pause/resume and reduced-motion poster fallback.
- Removed decorative form-bottom images and fixed 650 px minimum height from short forms; reduced surrounding padding on desktop/mobile.
- Fixed homepage upcoming intakes: the CMS query now filters future starts before pagination. Previously the oldest three records were fetched then removed, falsely hiding later intakes. Verified three future results from eleven eligible records and three visible homepage cards.
- Corrected the browser QA reload check to await network idle before asserting hydrated filter selection.

Validation: Nuxt typecheck and production build pass. Manual/automated Chrome checks pass video pause/resume, reduced-motion fallback, icon-only label/touch target, compact verification layout and all three favicon endpoints. Full public route matrix recorded in `public-routes.json` after the final run. Protected submissions/student login remain subject to the existing missing Turnstile configuration; successful paid/student journeys are not claimed here.

No deployment or DNS cutover is part of this review. The client server remains staged for a later domain deployment.
