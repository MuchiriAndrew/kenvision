import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_files_purpose" AS ENUM('resource', 'receipt', 'certificate');
  CREATE TYPE "public"."enum_users_sections" AS ENUM('applications', 'payments', 'enquiries', 'courses', 'students', 'certificates', 'announcements', 'resources', 'website', 'reports');
  CREATE TYPE "public"."enum_change_history_kind" AS ENUM('create', 'change', 'status', 'email', 'archive', 'delete', 'invitation', 'access');
  CREATE TYPE "public"."enum_notifications_kind" AS ENUM('payment', 'application', 'enquiry', 'intake-full', 'announcement');
  CREATE TYPE "public"."enum_attendance_mark" AS ENUM('here', 'away');
  CREATE TYPE "public"."enum_staff_invitations_sections" AS ENUM('applications', 'payments', 'enquiries', 'courses', 'students', 'certificates', 'announcements', 'resources', 'website', 'reports');
  CREATE TYPE "public"."enum_staff_invitations_role" AS ENUM('super-admin', 'registrar', 'finance', 'editor', 'custom');
  ALTER TYPE "public"."enum_users_role" ADD VALUE 'custom' BEFORE 'student';
  CREATE TABLE "users_sections" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_users_sections",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "change_history" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"action" varchar NOT NULL,
  	"kind" "enum_change_history_kind" DEFAULT 'change',
  	"section" varchar NOT NULL,
  	"who_id" integer,
  	"who_name" varchar NOT NULL,
  	"record_collection" varchar,
  	"record_id" varchar,
  	"record_title" varchar,
  	"changes" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "notifications" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL,
  	"detail" varchar,
  	"kind" "enum_notifications_kind" NOT NULL,
  	"section" varchar NOT NULL,
  	"record_collection" varchar,
  	"record_id" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "notifications_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "attendance" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"intake_id" integer NOT NULL,
  	"student_id" integer NOT NULL,
  	"day" varchar NOT NULL,
  	"mark" "enum_attendance_mark" NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "staff_invitations_sections" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_staff_invitations_sections",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "staff_invitations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"full_name" varchar NOT NULL,
  	"email" varchar NOT NULL,
  	"role" "enum_staff_invitations_role" NOT NULL,
  	"token_hash" varchar,
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"invited_by_id" integer,
  	"accepted_at" timestamp(3) with time zone,
  	"cancelled_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "staff_photos" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_small_url" varchar,
  	"sizes_small_width" numeric,
  	"sizes_small_height" numeric,
  	"sizes_small_mime_type" varchar,
  	"sizes_small_filesize" numeric,
  	"sizes_small_filename" varchar
  );
  
  DROP INDEX "payments_mpesa_code_idx";
  DROP INDEX "payments_application_idx";
  ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'student';
  ALTER TABLE "intakes" ALTER COLUMN "status" SET DEFAULT 'draft';
  ALTER TABLE "payments" ALTER COLUMN "student_id" DROP NOT NULL;
  ALTER TABLE "payments" ALTER COLUMN "method" SET DEFAULT 'M-Pesa';
  ALTER TABLE "legacy_content" ADD COLUMN "seo_image_id" integer;
  ALTER TABLE "files" ADD COLUMN "purpose" "enum_files_purpose";
  ALTER TABLE "users" ADD COLUMN "photo_id" integer;
  ALTER TABLE "users" ADD COLUMN "email_on_payment" boolean DEFAULT false;
  ALTER TABLE "users" ADD COLUMN "email_on_application" boolean DEFAULT false;
  ALTER TABLE "users" ADD COLUMN "email_on_enquiry" boolean DEFAULT false;
  ALTER TABLE "users" ADD COLUMN "email_on_intake_full" boolean DEFAULT false;
  ALTER TABLE "users" ADD COLUMN "removed_at" timestamp(3) with time zone;
  ALTER TABLE "users" ADD COLUMN "new_email" varchar;
  ALTER TABLE "users" ADD COLUMN "new_email_token_hash" varchar;
  ALTER TABLE "users" ADD COLUMN "new_email_expires_at" timestamp(3) with time zone;
  ALTER TABLE "content_pages" ADD COLUMN "archived_at" timestamp(3) with time zone;
  ALTER TABLE "_content_pages_v" ADD COLUMN "version_archived_at" timestamp(3) with time zone;
  ALTER TABLE "courses" ADD COLUMN "seo_image_id" integer;
  ALTER TABLE "courses" ADD COLUMN "archived_at" timestamp(3) with time zone;
  ALTER TABLE "intakes" ADD COLUMN "archived_at" timestamp(3) with time zone;
  ALTER TABLE "students" ADD COLUMN "archived_at" timestamp(3) with time zone;
  ALTER TABLE "enrollments" ADD COLUMN "student_name" varchar;
  ALTER TABLE "enrollments" ADD COLUMN "archived_at" timestamp(3) with time zone;
  ALTER TABLE "payments" ADD COLUMN "payer_name" varchar;
  ALTER TABLE "payments" ADD COLUMN "receipt_file_id" integer;
  ALTER TABLE "payments" ADD COLUMN "confirmed_at" timestamp(3) with time zone;
  ALTER TABLE "payments" ADD COLUMN "rejection_reason" varchar;
  ALTER TABLE "payments" ADD COLUMN "rejection_message" varchar;
  ALTER TABLE "payments" ADD COLUMN "rejected_by_id" integer;
  ALTER TABLE "payments" ADD COLUMN "rejected_at" timestamp(3) with time zone;
  ALTER TABLE "payments" ADD COLUMN "rejection_email_failed" boolean;
  ALTER TABLE "certificates" ADD COLUMN "intake_id" integer;
  ALTER TABLE "certificates" ADD COLUMN "student_name" varchar;
  ALTER TABLE "enquiries" ADD COLUMN "archived_at" timestamp(3) with time zone;
  ALTER TABLE "applications" ADD COLUMN "archived_at" timestamp(3) with time zone;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "change_history_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "notifications_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "attendance_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "staff_invitations_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "staff_photos_id" integer;
  ALTER TABLE "site_settings" ADD COLUMN "time_limits_application_hours" numeric DEFAULT 24;
  ALTER TABLE "site_settings" ADD COLUMN "time_limits_enquiry_hours" numeric DEFAULT 48;
  ALTER TABLE "users_sections" ADD CONSTRAINT "users_sections_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "change_history" ADD CONSTRAINT "change_history_who_id_users_id_fk" FOREIGN KEY ("who_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "notifications_rels" ADD CONSTRAINT "notifications_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."notifications"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "notifications_rels" ADD CONSTRAINT "notifications_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "attendance" ADD CONSTRAINT "attendance_intake_id_intakes_id_fk" FOREIGN KEY ("intake_id") REFERENCES "public"."intakes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "attendance" ADD CONSTRAINT "attendance_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "staff_invitations_sections" ADD CONSTRAINT "staff_invitations_sections_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."staff_invitations"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "staff_invitations" ADD CONSTRAINT "staff_invitations_invited_by_id_users_id_fk" FOREIGN KEY ("invited_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "users_sections_order_idx" ON "users_sections" USING btree ("order");
  CREATE INDEX "users_sections_parent_idx" ON "users_sections" USING btree ("parent_id");
  CREATE INDEX "change_history_section_idx" ON "change_history" USING btree ("section");
  CREATE INDEX "change_history_who_idx" ON "change_history" USING btree ("who_id");
  CREATE INDEX "change_history_updated_at_idx" ON "change_history" USING btree ("updated_at");
  CREATE INDEX "change_history_created_at_idx" ON "change_history" USING btree ("created_at");
  CREATE INDEX "recordCollection_recordId_idx" ON "change_history" USING btree ("record_collection","record_id");
  CREATE INDEX "notifications_section_idx" ON "notifications" USING btree ("section");
  CREATE INDEX "notifications_updated_at_idx" ON "notifications" USING btree ("updated_at");
  CREATE INDEX "notifications_created_at_idx" ON "notifications" USING btree ("created_at");
  CREATE INDEX "notifications_rels_order_idx" ON "notifications_rels" USING btree ("order");
  CREATE INDEX "notifications_rels_parent_idx" ON "notifications_rels" USING btree ("parent_id");
  CREATE INDEX "notifications_rels_path_idx" ON "notifications_rels" USING btree ("path");
  CREATE INDEX "notifications_rels_users_id_idx" ON "notifications_rels" USING btree ("users_id");
  CREATE INDEX "attendance_intake_idx" ON "attendance" USING btree ("intake_id");
  CREATE INDEX "attendance_student_idx" ON "attendance" USING btree ("student_id");
  CREATE INDEX "attendance_updated_at_idx" ON "attendance" USING btree ("updated_at");
  CREATE INDEX "attendance_created_at_idx" ON "attendance" USING btree ("created_at");
  CREATE UNIQUE INDEX "intake_student_day_idx" ON "attendance" USING btree ("intake_id","student_id","day");
  CREATE INDEX "staff_invitations_sections_order_idx" ON "staff_invitations_sections" USING btree ("order");
  CREATE INDEX "staff_invitations_sections_parent_idx" ON "staff_invitations_sections" USING btree ("parent_id");
  CREATE INDEX "staff_invitations_email_idx" ON "staff_invitations" USING btree ("email");
  CREATE INDEX "staff_invitations_token_hash_idx" ON "staff_invitations" USING btree ("token_hash");
  CREATE INDEX "staff_invitations_invited_by_idx" ON "staff_invitations" USING btree ("invited_by_id");
  CREATE INDEX "staff_invitations_updated_at_idx" ON "staff_invitations" USING btree ("updated_at");
  CREATE INDEX "staff_invitations_created_at_idx" ON "staff_invitations" USING btree ("created_at");
  CREATE INDEX "staff_photos_updated_at_idx" ON "staff_photos" USING btree ("updated_at");
  CREATE INDEX "staff_photos_created_at_idx" ON "staff_photos" USING btree ("created_at");
  CREATE UNIQUE INDEX "staff_photos_filename_idx" ON "staff_photos" USING btree ("filename");
  CREATE INDEX "staff_photos_sizes_small_sizes_small_filename_idx" ON "staff_photos" USING btree ("sizes_small_filename");
  ALTER TABLE "legacy_content" ADD CONSTRAINT "legacy_content_seo_image_id_media_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "users" ADD CONSTRAINT "users_photo_id_staff_photos_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."staff_photos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "courses" ADD CONSTRAINT "courses_seo_image_id_media_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payments" ADD CONSTRAINT "payments_receipt_file_id_files_id_fk" FOREIGN KEY ("receipt_file_id") REFERENCES "public"."files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payments" ADD CONSTRAINT "payments_rejected_by_id_users_id_fk" FOREIGN KEY ("rejected_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "certificates" ADD CONSTRAINT "certificates_intake_id_intakes_id_fk" FOREIGN KEY ("intake_id") REFERENCES "public"."intakes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_change_history_fk" FOREIGN KEY ("change_history_id") REFERENCES "public"."change_history"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_notifications_fk" FOREIGN KEY ("notifications_id") REFERENCES "public"."notifications"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_attendance_fk" FOREIGN KEY ("attendance_id") REFERENCES "public"."attendance"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_staff_invitations_fk" FOREIGN KEY ("staff_invitations_id") REFERENCES "public"."staff_invitations"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_staff_photos_fk" FOREIGN KEY ("staff_photos_id") REFERENCES "public"."staff_photos"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "legacy_content_seo_seo_image_idx" ON "legacy_content" USING btree ("seo_image_id");
  CREATE INDEX "files_purpose_idx" ON "files" USING btree ("purpose");
  CREATE INDEX "users_photo_idx" ON "users" USING btree ("photo_id");
  CREATE INDEX "users_removed_at_idx" ON "users" USING btree ("removed_at");
  CREATE INDEX "users_new_email_token_hash_idx" ON "users" USING btree ("new_email_token_hash");
  CREATE INDEX "content_pages_archived_at_idx" ON "content_pages" USING btree ("archived_at");
  CREATE INDEX "_content_pages_v_version_version_archived_at_idx" ON "_content_pages_v" USING btree ("version_archived_at");
  CREATE INDEX "courses_seo_seo_image_idx" ON "courses" USING btree ("seo_image_id");
  CREATE INDEX "courses_archived_at_idx" ON "courses" USING btree ("archived_at");
  CREATE INDEX "intakes_archived_at_idx" ON "intakes" USING btree ("archived_at");
  CREATE INDEX "students_archived_at_idx" ON "students" USING btree ("archived_at");
  CREATE INDEX "enrollments_student_name_idx" ON "enrollments" USING btree ("student_name");
  CREATE INDEX "enrollments_archived_at_idx" ON "enrollments" USING btree ("archived_at");
  CREATE INDEX "payments_payer_name_idx" ON "payments" USING btree ("payer_name");
  CREATE INDEX "payments_receipt_file_idx" ON "payments" USING btree ("receipt_file_id");
  CREATE INDEX "payments_rejected_by_idx" ON "payments" USING btree ("rejected_by_id");
  CREATE INDEX "status_mpesaCode_idx" ON "payments" USING btree ("status","mpesa_code");
  CREATE INDEX "certificates_intake_idx" ON "certificates" USING btree ("intake_id");
  CREATE INDEX "certificates_student_name_idx" ON "certificates" USING btree ("student_name");
  CREATE INDEX "enquiries_archived_at_idx" ON "enquiries" USING btree ("archived_at");
  CREATE INDEX "applications_archived_at_idx" ON "applications" USING btree ("archived_at");
  CREATE INDEX "payload_locked_documents_rels_change_history_id_idx" ON "payload_locked_documents_rels" USING btree ("change_history_id");
  CREATE INDEX "payload_locked_documents_rels_notifications_id_idx" ON "payload_locked_documents_rels" USING btree ("notifications_id");
  CREATE INDEX "payload_locked_documents_rels_attendance_id_idx" ON "payload_locked_documents_rels" USING btree ("attendance_id");
  CREATE INDEX "payload_locked_documents_rels_staff_invitations_id_idx" ON "payload_locked_documents_rels" USING btree ("staff_invitations_id");
  CREATE INDEX "payload_locked_documents_rels_staff_photos_id_idx" ON "payload_locked_documents_rels" USING btree ("staff_photos_id");
  CREATE INDEX "payments_application_idx" ON "payments" USING btree ("application_id");
  -- PAY-8: a code can be used again only after its payment was rejected.
  CREATE UNIQUE INDEX "payments_mpesa_code_live_idx" ON "payments" USING btree (upper("mpesa_code")) WHERE "mpesa_code" <> '' AND "status" NOT IN ('rejected', 'failed');`)
  await db.execute(sql`
  -- Fill the new columns from what is already known. Nothing that exists is changed.
  UPDATE "payments" p SET "payer_name" = s."full_name" FROM "students" s WHERE s."id" = p."student_id" AND p."payer_name" IS NULL;
  UPDATE "payments" p SET "payer_name" = a."applicant_name" FROM "applications" a WHERE a."id" = p."application_id" AND p."payer_name" IS NULL;
  UPDATE "payments" SET "confirmed_at" = coalesce("paid_at", "created_at") WHERE "status" IN ('confirmed', 'paid') AND "confirmed_at" IS NULL;
  UPDATE "enrollments" e SET "student_name" = s."full_name" FROM "students" s WHERE s."id" = e."student_id" AND e."student_name" IS NULL;
  UPDATE "certificates" c SET "student_name" = s."full_name" FROM "students" s WHERE s."id" = c."student_id" AND c."student_name" IS NULL;
  UPDATE "files" f SET "purpose" = 'certificate' WHERE "purpose" IS NULL AND EXISTS (SELECT 1 FROM "certificates" c WHERE c."certificate_file_id" = f."id");
  UPDATE "files" SET "purpose" = 'resource' WHERE "purpose" IS NULL;
  UPDATE "courses" SET
    "seo_title" = coalesce(nullif("seo_title", ''), "meta_title"),
    "seo_description" = coalesce(nullif("seo_description", ''), "meta_description"),
    "seo_image_id" = coalesce("seo_image_id", "meta_image_id")
    WHERE "meta_title" IS NOT NULL OR "meta_description" IS NOT NULL OR "meta_image_id" IS NOT NULL;
  UPDATE "content_pages" SET
    "seo_title" = coalesce(nullif("seo_title", ''), "meta_title"),
    "seo_description" = coalesce(nullif("seo_description", ''), "meta_description"),
    "seo_image_id" = coalesce("seo_image_id", "meta_image_id")
    WHERE "meta_title" IS NOT NULL OR "meta_description" IS NOT NULL OR "meta_image_id" IS NOT NULL;
  -- A payment sent with an application now has a record of its own to confirm.
  INSERT INTO "payments" ("reference", "application_id", "student_id", "intake_id", "payer_name", "method", "amount", "currency", "mpesa_code", "status", "paid_at", "created_at", "updated_at")
    SELECT 'PAY-' || a."reference", a."id", a."student_id", a."intake_id", a."applicant_name", 'M-Pesa',
      coalesce(i."fee", 0) * greatest(coalesce(a."trainee_count", 1), 1), coalesce(i."currency", 'KES'), upper(trim(a."mpesa_code")), 'pending',
      coalesce(a."mpesa_submitted_at", a."updated_at"), coalesce(a."mpesa_submitted_at", a."updated_at"), now()
    FROM "applications" a JOIN "intakes" i ON i."id" = a."intake_id"
    WHERE a."status" = 'payment-submitted' AND a."mpesa_code" <> ''
      AND NOT EXISTS (SELECT 1 FROM "payments" p WHERE p."application_id" = a."id" OR upper(p."mpesa_code") = upper(trim(a."mpesa_code")));`)
}

/**
 * Takes the new tables and columns away, and what was written in them.
 * It stops if the new screens have saved something the old ones cannot hold, such as two payments with one code.
 */
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "users_sections" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "change_history" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "notifications" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "notifications_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "attendance" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "staff_invitations_sections" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "staff_invitations" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "staff_photos" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "users_sections" CASCADE;
  DROP TABLE "change_history" CASCADE;
  DROP TABLE "notifications" CASCADE;
  DROP TABLE "notifications_rels" CASCADE;
  DROP TABLE "attendance" CASCADE;
  DROP TABLE "staff_invitations_sections" CASCADE;
  DROP TABLE "staff_invitations" CASCADE;
  DROP TABLE "staff_photos" CASCADE;
  ALTER TABLE "legacy_content" DROP CONSTRAINT IF EXISTS "legacy_content_seo_image_id_media_id_fk";
  
  ALTER TABLE "users" DROP CONSTRAINT IF EXISTS "users_photo_id_staff_photos_id_fk";
  
  ALTER TABLE "courses" DROP CONSTRAINT IF EXISTS "courses_seo_image_id_media_id_fk";
  
  ALTER TABLE "payments" DROP CONSTRAINT IF EXISTS "payments_receipt_file_id_files_id_fk";
  
  ALTER TABLE "payments" DROP CONSTRAINT IF EXISTS "payments_rejected_by_id_users_id_fk";
  
  ALTER TABLE "certificates" DROP CONSTRAINT IF EXISTS "certificates_intake_id_intakes_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_change_history_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_notifications_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_attendance_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_staff_invitations_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_staff_photos_fk";
  
  ALTER TABLE "users" ALTER COLUMN "role" SET DATA TYPE text;
  ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'super-admin'::text;
  DROP TYPE "public"."enum_users_role";
  CREATE TYPE "public"."enum_users_role" AS ENUM('super-admin', 'registrar', 'finance', 'editor', 'student', 'admin');
  ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'super-admin'::"public"."enum_users_role";
  ALTER TABLE "users" ALTER COLUMN "role" SET DATA TYPE "public"."enum_users_role" USING "role"::"public"."enum_users_role";
  DROP INDEX "legacy_content_seo_seo_image_idx";
  DROP INDEX "files_purpose_idx";
  DROP INDEX "users_photo_idx";
  DROP INDEX "users_removed_at_idx";
  DROP INDEX "users_new_email_token_hash_idx";
  DROP INDEX "content_pages_archived_at_idx";
  DROP INDEX "_content_pages_v_version_version_archived_at_idx";
  DROP INDEX "courses_seo_seo_image_idx";
  DROP INDEX "courses_archived_at_idx";
  DROP INDEX "intakes_archived_at_idx";
  DROP INDEX "students_archived_at_idx";
  DROP INDEX "enrollments_student_name_idx";
  DROP INDEX "enrollments_archived_at_idx";
  DROP INDEX "payments_payer_name_idx";
  DROP INDEX "payments_receipt_file_idx";
  DROP INDEX "payments_rejected_by_idx";
  DROP INDEX "status_mpesaCode_idx";
  DROP INDEX "certificates_intake_idx";
  DROP INDEX "certificates_student_name_idx";
  DROP INDEX "enquiries_archived_at_idx";
  DROP INDEX "applications_archived_at_idx";
  DROP INDEX "payload_locked_documents_rels_change_history_id_idx";
  DROP INDEX "payload_locked_documents_rels_notifications_id_idx";
  DROP INDEX "payload_locked_documents_rels_attendance_id_idx";
  DROP INDEX "payload_locked_documents_rels_staff_invitations_id_idx";
  DROP INDEX "payload_locked_documents_rels_staff_photos_id_idx";
  DROP INDEX "payments_application_idx";
  DROP INDEX "payments_mpesa_code_live_idx";
  ALTER TABLE "intakes" ALTER COLUMN "status" SET DEFAULT 'open';
  ALTER TABLE "payments" ALTER COLUMN "student_id" SET NOT NULL;
  ALTER TABLE "payments" ALTER COLUMN "method" DROP DEFAULT;
  CREATE UNIQUE INDEX "payments_mpesa_code_idx" ON "payments" USING btree ("mpesa_code");
  CREATE UNIQUE INDEX "payments_application_idx" ON "payments" USING btree ("application_id");
  ALTER TABLE "legacy_content" DROP COLUMN "seo_image_id";
  ALTER TABLE "files" DROP COLUMN "purpose";
  ALTER TABLE "users" DROP COLUMN "photo_id";
  ALTER TABLE "users" DROP COLUMN "email_on_payment";
  ALTER TABLE "users" DROP COLUMN "email_on_application";
  ALTER TABLE "users" DROP COLUMN "email_on_enquiry";
  ALTER TABLE "users" DROP COLUMN "email_on_intake_full";
  ALTER TABLE "users" DROP COLUMN "removed_at";
  ALTER TABLE "users" DROP COLUMN "new_email";
  ALTER TABLE "users" DROP COLUMN "new_email_token_hash";
  ALTER TABLE "users" DROP COLUMN "new_email_expires_at";
  ALTER TABLE "content_pages" DROP COLUMN "archived_at";
  ALTER TABLE "_content_pages_v" DROP COLUMN "version_archived_at";
  ALTER TABLE "courses" DROP COLUMN "seo_image_id";
  ALTER TABLE "courses" DROP COLUMN "archived_at";
  ALTER TABLE "intakes" DROP COLUMN "archived_at";
  ALTER TABLE "students" DROP COLUMN "archived_at";
  ALTER TABLE "enrollments" DROP COLUMN "student_name";
  ALTER TABLE "enrollments" DROP COLUMN "archived_at";
  ALTER TABLE "payments" DROP COLUMN "payer_name";
  ALTER TABLE "payments" DROP COLUMN "receipt_file_id";
  ALTER TABLE "payments" DROP COLUMN "confirmed_at";
  ALTER TABLE "payments" DROP COLUMN "rejection_reason";
  ALTER TABLE "payments" DROP COLUMN "rejection_message";
  ALTER TABLE "payments" DROP COLUMN "rejected_by_id";
  ALTER TABLE "payments" DROP COLUMN "rejected_at";
  ALTER TABLE "payments" DROP COLUMN "rejection_email_failed";
  ALTER TABLE "certificates" DROP COLUMN "intake_id";
  ALTER TABLE "certificates" DROP COLUMN "student_name";
  ALTER TABLE "enquiries" DROP COLUMN "archived_at";
  ALTER TABLE "applications" DROP COLUMN "archived_at";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "change_history_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "notifications_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "attendance_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "staff_invitations_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "staff_photos_id";
  ALTER TABLE "site_settings" DROP COLUMN "time_limits_application_hours";
  ALTER TABLE "site_settings" DROP COLUMN "time_limits_enquiry_hours";
  DROP TYPE "public"."enum_files_purpose";
  DROP TYPE "public"."enum_users_sections";
  DROP TYPE "public"."enum_change_history_kind";
  DROP TYPE "public"."enum_notifications_kind";
  DROP TYPE "public"."enum_attendance_mark";
  DROP TYPE "public"."enum_staff_invitations_sections";
  DROP TYPE "public"."enum_staff_invitations_role";`)
}
