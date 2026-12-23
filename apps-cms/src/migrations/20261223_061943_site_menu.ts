import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Columns that were added to staging by hand and had no migration, so a database built from
// migrations alone was missing them. Staging already has them all, and this leaves it unchanged.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "menu_configuration" jsonb;
  ALTER TABLE "announcements" ADD COLUMN IF NOT EXISTS "notify_by_email" boolean DEFAULT false;
  ALTER TABLE "announcements" ADD COLUMN IF NOT EXISTS "email_log" jsonb;
  ALTER TABLE "certificates" ADD COLUMN IF NOT EXISTS "email_log" jsonb;
  ALTER TABLE "enquiries" ADD COLUMN IF NOT EXISTS "email_log" jsonb;
  ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "email_log" jsonb;`)
}

// Only the menu is new here. The email columns hold records of what was sent, so they stay.
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "site_settings" DROP COLUMN IF EXISTS "menu_configuration";`)
}
