# Kenvision CMS

Payload 3 on Next.js, with PostgreSQL and our own admin screens. Staff sign in at `/admin`.

- **Developers:** [docs/CMS_OPERATIONS.md](../docs/CMS_OPERATIONS.md) covers setup, structure, tests, migrations and releases.
- **Staff:** [docs/handover/CMS_GUIDE.md](../docs/handover/CMS_GUIDE.md).

The database only changes through migrations. Run `pnpm payload migrate` before the first start and after pulling new ones.
