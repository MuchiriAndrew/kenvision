import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Named so that it sorts after 20261217_kenvision_tumizi: `payload migrate:create` compares the
// schema with the snapshot of the last file by name, and that older snapshot lacks these tables.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TYPE "public"."enum_legacy_content_template" AS ENUM('article', 'course', 'event', 'download', 'page', 'topic');
  CREATE TYPE "public"."enum_legacy_content_listing" AS ENUM('articles', 'courses', 'events', 'downloads');
  ALTER TABLE "legacy_content" ALTER COLUMN "content_mode" SET DEFAULT 'richText';
  ALTER TABLE "legacy_content" ADD COLUMN "badge" varchar;
  ALTER TABLE "legacy_content" ADD COLUMN "details_starts_at" timestamp(3) with time zone;
  ALTER TABLE "legacy_content" ADD COLUMN "details_ends_at" timestamp(3) with time zone;
  ALTER TABLE "legacy_content" ADD COLUMN "details_fee" varchar;
  ALTER TABLE "legacy_content" ADD COLUMN "details_venue" varchar;
  ALTER TABLE "legacy_content" ADD COLUMN "details_address" varchar;
  ALTER TABLE "legacy_content" ADD COLUMN "details_intake_id" integer;
  ALTER TABLE "legacy_content" ADD COLUMN "original_excerpt" varchar;
  ALTER TABLE "legacy_content" ADD COLUMN "template" "enum_legacy_content_template" DEFAULT 'article';
  ALTER TABLE "legacy_content" ADD COLUMN "listing" "enum_legacy_content_listing";
  CREATE TABLE "legacy_content_rels" (
    "id" serial PRIMARY KEY NOT NULL,
    "order" integer,
    "parent_id" integer NOT NULL,
    "path" varchar NOT NULL,
    "legacy_content_id" integer
  );
  ALTER TABLE "legacy_content" ADD CONSTRAINT "legacy_content_details_intake_id_intakes_id_fk" FOREIGN KEY ("details_intake_id") REFERENCES "public"."intakes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "legacy_content_rels" ADD CONSTRAINT "legacy_content_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."legacy_content"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "legacy_content_rels" ADD CONSTRAINT "legacy_content_rels_legacy_content_fk" FOREIGN KEY ("legacy_content_id") REFERENCES "public"."legacy_content"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "legacy_content_details_details_starts_at_idx" ON "legacy_content" USING btree ("details_starts_at");
  CREATE INDEX "legacy_content_details_details_ends_at_idx" ON "legacy_content" USING btree ("details_ends_at");
  CREATE INDEX "legacy_content_details_details_intake_idx" ON "legacy_content" USING btree ("details_intake_id");
  CREATE INDEX "legacy_content_template_idx" ON "legacy_content" USING btree ("template");
  CREATE INDEX "legacy_content_published_at_idx" ON "legacy_content" USING btree ("published_at");
  CREATE INDEX "legacy_content_rels_order_idx" ON "legacy_content_rels" USING btree ("order");
  CREATE INDEX "legacy_content_rels_parent_idx" ON "legacy_content_rels" USING btree ("parent_id");
  CREATE INDEX "legacy_content_rels_path_idx" ON "legacy_content_rels" USING btree ("path");
  CREATE INDEX "legacy_content_rels_legacy_content_id_idx" ON "legacy_content_rels" USING btree ("legacy_content_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP TABLE "legacy_content_rels" CASCADE;
  DROP INDEX "legacy_content_template_idx";
  DROP INDEX "legacy_content_published_at_idx";
  ALTER TABLE "legacy_content" DROP COLUMN "badge", DROP COLUMN "details_starts_at", DROP COLUMN "details_ends_at", DROP COLUMN "details_fee", DROP COLUMN "details_venue", DROP COLUMN "details_address", DROP COLUMN "details_intake_id", DROP COLUMN "original_excerpt", DROP COLUMN "template", DROP COLUMN "listing";
  ALTER TABLE "legacy_content" ALTER COLUMN "content_mode" SET DEFAULT 'html';
  DROP TYPE "public"."enum_legacy_content_template";
  DROP TYPE "public"."enum_legacy_content_listing";`)
}
