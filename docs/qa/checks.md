# Local E/F checks — 3 December 2026

- Nuxt production build: pass.
- Payload production build: pass.
- Nuxt TypeScript check: pass (local site-url warning only).
- Existing BFF security integration suite: 14/14 pass (mocked CMS and Turnstile).
- Public browser checks: 66 route/viewport combinations, CMS image attributes/loading/origin, overflow, page exceptions, filter persistence, 404, admin redirect. See `public-routes.json`.
- Database-backed content lifecycle: draft isolation, configured draft preview, publish/update/unpublish invalidation and unauthorised purge rejection pass. Test record removed after completion.
- Seed idempotency: rerun preserved 6 published pages, 14 courses, 17 intakes and 18 media records in the existing local database.
- Lighthouse: see `lighthouse.json`. Local mobile simulation, production Node server and CMS; scores do not replace production/device checks.

The automated browser suite does not submit live forms or email recipients. Real email delivery, Turnstile verification, client content approvals and production checks remain separate release gates.
