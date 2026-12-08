# Kenvision Payload CMS

Payload 3 with PostgreSQL. The CMS admin is served at `/admin` on port 3000 (port 3001 when using the repository Docker Compose mapping). See the root README for local setup and editorial collection descriptions.

Copy `.env.example` to `.env`, set a private `PAYLOAD_SECRET`, then run the Compose file from the repository root:

```sh
docker compose -f apps-cms/docker-compose.yml up
```

For local development without Compose, set `DATABASE_URL` to the local PostgreSQL instance and run `pnpm install && pnpm dev` from this directory. The Postgres adapter uses development schema push by default; use Payload migrations for production changes.
