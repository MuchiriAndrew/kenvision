import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'
export async function up({db}:MigrateUpArgs) {
  await db.execute(sql`ALTER TABLE applications ADD COLUMN IF NOT EXISTS tumizi jsonb;`)
}
export async function down({db}:MigrateDownArgs) {
  await db.execute(sql`ALTER TABLE applications DROP COLUMN IF EXISTS tumizi;`)
}
