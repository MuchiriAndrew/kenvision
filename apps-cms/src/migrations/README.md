# CMS schema lifecycle

Fresh databases: run `NODE_ENV=production pnpm payload migrate` before starting Payload. The initial migration creates the complete schema; the fresh-database migration was exercised on a dedicated local PostgreSQL database.

Existing development databases created with schema push: **do not run the initial CREATE TABLE migration over existing tables**. Back up using a pg_dump version matching the server, bring its schema level first, then run `pnpm upgrade:local`. Payload no longer does this when it starts in development, because schema push is off. Unless the data matters, a new database is simpler. That command preserves records and upgrades legacy administrator roles and intake slugs. For an existing populated production database, generate a migration against its schema snapshot rather than marking the initial migration applied blindly. Test its backup restore and migration on a copy first.

Private file relationships changed from public Media to Files. The local upgrade had zero resources/certificates/media records, verified before schema push. If importing a populated legacy database, copy its resource and certificate media bytes to Files and explicitly remap relationships before changing their foreign keys. Numeric IDs from Media must never be assumed to identify Files.

Acceptance checks use an empty, disposable database whose URL is supplied through `TEST_DATABASE_URL` and contains `acceptance`. Run `pnpm check:admissions`. The script creates records and is deliberately refused against a populated database.
