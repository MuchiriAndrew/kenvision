import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_legacy_content_content_mode" AS ENUM('html', 'richText');
  CREATE TABLE "legacy_content_downloads" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "label" varchar NOT NULL,
    "file_id" integer NOT NULL
  );

  CREATE TABLE "legacy_content" (
    "id" serial PRIMARY KEY NOT NULL,
    "title" varchar NOT NULL,
    "path" varchar NOT NULL,
    "published" boolean DEFAULT false,
    "source_type" varchar,
    "excerpt" varchar,
    "featured_image_id" integer,
    "content_mode" "enum_legacy_content_content_mode" DEFAULT 'html',
    "body_html" varchar,
    "body" jsonb,
    "redirect_to" varchar,
    "published_at" timestamp(3) with time zone,
    "source_id" numeric,
    "source_key" varchar NOT NULL,
    "source_url" varchar,
    "source_modified_at" timestamp(3) with time zone,
    "import_hash" varchar,
    "review_notes" varchar,
    "seo_title" varchar,
    "seo_description" varchar,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "legacy_assets" (
    "id" serial PRIMARY KEY NOT NULL,
    "path" varchar NOT NULL,
    "file_id" integer NOT NULL,
    "source_id" numeric,
    "source_url" varchar,
    "source_hash" varchar,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "legacy_content_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "legacy_assets_id" integer;
  ALTER TABLE "legacy_content_downloads" ADD CONSTRAINT "legacy_content_downloads_file_id_media_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "legacy_content_downloads" ADD CONSTRAINT "legacy_content_downloads_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."legacy_content"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "legacy_content" ADD CONSTRAINT "legacy_content_featured_image_id_media_id_fk" FOREIGN KEY ("featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "legacy_assets" ADD CONSTRAINT "legacy_assets_file_id_media_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "legacy_content_downloads_order_idx" ON "legacy_content_downloads" USING btree ("_order");
  CREATE INDEX "legacy_content_downloads_parent_id_idx" ON "legacy_content_downloads" USING btree ("_parent_id");
  CREATE INDEX "legacy_content_downloads_file_idx" ON "legacy_content_downloads" USING btree ("file_id");
  CREATE UNIQUE INDEX "legacy_content_path_idx" ON "legacy_content" USING btree ("path");
  CREATE INDEX "legacy_content_published_idx" ON "legacy_content" USING btree ("published");
  CREATE INDEX "legacy_content_source_type_idx" ON "legacy_content" USING btree ("source_type");
  CREATE INDEX "legacy_content_featured_image_idx" ON "legacy_content" USING btree ("featured_image_id");
  CREATE INDEX "legacy_content_source_id_idx" ON "legacy_content" USING btree ("source_id");
  CREATE UNIQUE INDEX "legacy_content_source_key_idx" ON "legacy_content" USING btree ("source_key");
  CREATE INDEX "legacy_content_updated_at_idx" ON "legacy_content" USING btree ("updated_at");
  CREATE INDEX "legacy_content_created_at_idx" ON "legacy_content" USING btree ("created_at");
  CREATE UNIQUE INDEX "legacy_assets_path_idx" ON "legacy_assets" USING btree ("path");
  CREATE INDEX "legacy_assets_file_idx" ON "legacy_assets" USING btree ("file_id");
  CREATE INDEX "legacy_assets_updated_at_idx" ON "legacy_assets" USING btree ("updated_at");
  CREATE INDEX "legacy_assets_created_at_idx" ON "legacy_assets" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_legacy_content_fk" FOREIGN KEY ("legacy_content_id") REFERENCES "public"."legacy_content"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_legacy_assets_fk" FOREIGN KEY ("legacy_assets_id") REFERENCES "public"."legacy_assets"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_legacy_content_id_idx" ON "payload_locked_documents_rels" USING btree ("legacy_content_id");
  CREATE INDEX "payload_locked_documents_rels_legacy_assets_id_idx" ON "payload_locked_documents_rels" USING btree ("legacy_assets_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "legacy_content_downloads" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "legacy_content" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "legacy_assets" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "legacy_content_downloads" CASCADE;
  DROP TABLE "legacy_content" CASCADE;
  DROP TABLE "legacy_assets" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_legacy_content_fk";

  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_legacy_assets_fk";

  DROP INDEX "payload_locked_documents_rels_legacy_content_id_idx";
  DROP INDEX "payload_locked_documents_rels_legacy_assets_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "legacy_content_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "legacy_assets_id";
  DROP TYPE "public"."enum_legacy_content_content_mode";`)
}
