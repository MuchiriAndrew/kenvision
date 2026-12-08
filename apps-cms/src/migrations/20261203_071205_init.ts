import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_users_role" AS ENUM('super-admin', 'registrar', 'finance', 'editor', 'student', 'admin');
  CREATE TYPE "public"."enum_content_pages_copy_overrides_target" AS ENUM('h1', 'h2', 'h3', 'p', 'a', 'button', 'label', 'th', 'td', 'small', 'strong', 'li', 'summary');
  CREATE TYPE "public"."enum_content_pages_blocks_hero_variant" AS ENUM('dark', 'light', 'image');
  CREATE TYPE "public"."enum_content_pages_blocks_split_image_side" AS ENUM('left', 'right');
  CREATE TYPE "public"."enum_content_pages_blocks_form_embed_form_type" AS ENUM('contact', 'corporate', 'site-survey');
  CREATE TYPE "public"."enum_content_pages_blocks_image_text_image_side" AS ENUM('left', 'right');
  CREATE TYPE "public"."enum_content_pages_render_mode" AS ENUM('prototype', 'native');
  CREATE TYPE "public"."enum_content_pages_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__content_pages_v_version_copy_overrides_target" AS ENUM('h1', 'h2', 'h3', 'p', 'a', 'button', 'label', 'th', 'td', 'small', 'strong', 'li', 'summary');
  CREATE TYPE "public"."enum__content_pages_v_blocks_hero_variant" AS ENUM('dark', 'light', 'image');
  CREATE TYPE "public"."enum__content_pages_v_blocks_split_image_side" AS ENUM('left', 'right');
  CREATE TYPE "public"."enum__content_pages_v_blocks_form_embed_form_type" AS ENUM('contact', 'corporate', 'site-survey');
  CREATE TYPE "public"."enum__content_pages_v_blocks_image_text_image_side" AS ENUM('left', 'right');
  CREATE TYPE "public"."enum__content_pages_v_version_render_mode" AS ENUM('prototype', 'native');
  CREATE TYPE "public"."enum__content_pages_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_courses_delivery_modes" AS ENUM('In person', 'Online', 'Hybrid');
  CREATE TYPE "public"."enum_courses_category" AS ENUM('Security Systems', 'Automotive', 'Electrical & Power', 'ICT & Technical', 'Professional & Management');
  CREATE TYPE "public"."enum_intakes_currency" AS ENUM('KES', 'USD');
  CREATE TYPE "public"."enum_intakes_status" AS ENUM('open', 'filling', 'full', 'closed', 'draft');
  CREATE TYPE "public"."enum_students_status" AS ENUM('active', 'inactive', 'suspended', 'alumni');
  CREATE TYPE "public"."enum_students_access_portal_access" AS ENUM('none', 'active', 'suspended');
  CREATE TYPE "public"."enum_enrollments_source" AS ENUM('application', 'staff', 'portal-booking');
  CREATE TYPE "public"."enum_enrollments_status" AS ENUM('pending-payment', 'confirmed', 'in-progress', 'completed', 'cancelled');
  CREATE TYPE "public"."enum_course_resources_resource_type" AS ENUM('document', 'video', 'link', 'image');
  CREATE TYPE "public"."enum_announcements_audience" AS ENUM('all', 'intake', 'course');
  CREATE TYPE "public"."enum_payments_method" AS ENUM('M-Pesa', 'Bank transfer', 'Cash', 'Card', 'PayPal');
  CREATE TYPE "public"."enum_payments_status" AS ENUM('pending', 'confirmed', 'rejected', 'refunded', 'paid', 'failed');
  CREATE TYPE "public"."enum_certificates_status" AS ENUM('valid', 'revoked');
  CREATE TYPE "public"."enum_enquiries_type" AS ENUM('general', 'corporate-training', 'site-survey');
  CREATE TYPE "public"."enum_enquiries_status" AS ENUM('new', 'in-progress', 'closed');
  CREATE TYPE "public"."enum_applications_payment_method" AS ENUM('M-Pesa', 'PayPal or card', 'Bank transfer', 'Cash at the office');
  CREATE TYPE "public"."enum_applications_payment_status" AS ENUM('pending', 'paid', 'failed', 'refunded');
  CREATE TYPE "public"."enum_applications_status" AS ENUM('new', 'awaiting-payment', 'payment-submitted', 'confirmed', 'rejected', 'cancelled', 'reviewing');
  CREATE TYPE "public"."enum_redirects_to_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum_site_settings_payment_instructions_mpesa_type" AS ENUM('till', 'paybill', 'phone');
  CREATE TABLE "files" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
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
  	"focal_y" numeric
  );
  
  CREATE TABLE "testimonials" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"quote" varchar NOT NULL,
  	"person" varchar NOT NULL,
  	"organization" varchar,
  	"photo_id" integer,
  	"sort_order" numeric DEFAULT 0,
  	"published" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "clients" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"logo_id" integer,
  	"url" varchar,
  	"sort_order" numeric DEFAULT 0,
  	"published" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "team_members" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"role" varchar,
  	"bio" varchar,
  	"photo_id" integer,
  	"sort_order" numeric DEFAULT 0,
  	"published" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"full_name" varchar,
  	"phone" varchar,
  	"role" "enum_users_role" DEFAULT 'super-admin' NOT NULL,
  	"student_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"credit" varchar,
  	"source_url" varchar,
  	"alt" varchar NOT NULL,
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
  	"sizes_thumb_url" varchar,
  	"sizes_thumb_width" numeric,
  	"sizes_thumb_height" numeric,
  	"sizes_thumb_mime_type" varchar,
  	"sizes_thumb_filesize" numeric,
  	"sizes_thumb_filename" varchar,
  	"sizes_card_url" varchar,
  	"sizes_card_width" numeric,
  	"sizes_card_height" numeric,
  	"sizes_card_mime_type" varchar,
  	"sizes_card_filesize" numeric,
  	"sizes_card_filename" varchar,
  	"sizes_hero_url" varchar,
  	"sizes_hero_width" numeric,
  	"sizes_hero_height" numeric,
  	"sizes_hero_mime_type" varchar,
  	"sizes_hero_filesize" numeric,
  	"sizes_hero_filename" varchar,
  	"sizes_og_url" varchar,
  	"sizes_og_width" numeric,
  	"sizes_og_height" numeric,
  	"sizes_og_mime_type" varchar,
  	"sizes_og_filesize" numeric,
  	"sizes_og_filename" varchar
  );
  
  CREATE TABLE "content_pages_copy_overrides" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"target" "enum_content_pages_copy_overrides_target" DEFAULT 'h2',
  	"index" numeric DEFAULT 0,
  	"content" varchar
  );
  
  CREATE TABLE "content_pages_home_content_services" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar
  );
  
  CREATE TABLE "content_pages_home_content_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"number" varchar,
  	"title" varchar,
  	"body" varchar
  );
  
  CREATE TABLE "content_pages_home_content_disciplines" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"body" varchar
  );
  
  CREATE TABLE "content_pages_home_content_countries" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar
  );
  
  CREATE TABLE "content_pages_blocks_hero_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar
  );
  
  CREATE TABLE "content_pages_blocks_hero" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"eyebrow" varchar,
  	"title" varchar,
  	"lead" varchar,
  	"image_id" integer,
  	"variant" "enum_content_pages_blocks_hero_variant",
  	"hidden" boolean DEFAULT false,
  	"block_name" varchar
  );
  
  CREATE TABLE "content_pages_blocks_stats_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar,
  	"label" varchar
  );
  
  CREATE TABLE "content_pages_blocks_stats" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"hidden" boolean DEFAULT false,
  	"block_name" varchar
  );
  
  CREATE TABLE "content_pages_blocks_card_grid_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"body" varchar,
  	"image_id" integer,
  	"url" varchar
  );
  
  CREATE TABLE "content_pages_blocks_card_grid" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"category" varchar,
  	"hidden" boolean DEFAULT false,
  	"block_name" varchar
  );
  
  CREATE TABLE "content_pages_blocks_steps_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"number" varchar,
  	"title" varchar,
  	"body" varchar
  );
  
  CREATE TABLE "content_pages_blocks_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"hidden" boolean DEFAULT false,
  	"block_name" varchar
  );
  
  CREATE TABLE "content_pages_blocks_next_intakes" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"limit" numeric DEFAULT 3,
  	"hidden" boolean DEFAULT false,
  	"block_name" varchar
  );
  
  CREATE TABLE "content_pages_blocks_disciplines_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"body" varchar,
  	"image_id" integer,
  	"url" varchar
  );
  
  CREATE TABLE "content_pages_blocks_disciplines" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"hidden" boolean DEFAULT false,
  	"block_name" varchar
  );
  
  CREATE TABLE "content_pages_blocks_clients_strip" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"hidden" boolean DEFAULT false,
  	"block_name" varchar
  );
  
  CREATE TABLE "content_pages_blocks_testimonials" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"hidden" boolean DEFAULT false,
  	"block_name" varchar
  );
  
  CREATE TABLE "content_pages_blocks_split" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"body" jsonb,
  	"image_id" integer,
  	"image_side" "enum_content_pages_blocks_split_image_side",
  	"hidden" boolean DEFAULT false,
  	"block_name" varchar
  );
  
  CREATE TABLE "content_pages_blocks_timeline_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"year" varchar,
  	"title" varchar,
  	"body" varchar,
  	"image_id" integer
  );
  
  CREATE TABLE "content_pages_blocks_timeline" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"hidden" boolean DEFAULT false,
  	"block_name" varchar
  );
  
  CREATE TABLE "content_pages_blocks_team" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"hidden" boolean DEFAULT false,
  	"block_name" varchar
  );
  
  CREATE TABLE "content_pages_blocks_faq_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"question" varchar,
  	"answer" jsonb
  );
  
  CREATE TABLE "content_pages_blocks_faq" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"hidden" boolean DEFAULT false,
  	"block_name" varchar
  );
  
  CREATE TABLE "content_pages_blocks_policy_sections_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"body" jsonb
  );
  
  CREATE TABLE "content_pages_blocks_policy_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"hidden" boolean DEFAULT false,
  	"block_name" varchar
  );
  
  CREATE TABLE "content_pages_blocks_form_embed" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"form_type" "enum_content_pages_blocks_form_embed_form_type",
  	"hidden" boolean DEFAULT false,
  	"block_name" varchar
  );
  
  CREATE TABLE "content_pages_blocks_cta_band_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar
  );
  
  CREATE TABLE "content_pages_blocks_cta_band" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"body" varchar,
  	"image_id" integer,
  	"hidden" boolean DEFAULT false,
  	"block_name" varchar
  );
  
  CREATE TABLE "content_pages_blocks_text" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"body" jsonb,
  	"block_name" varchar
  );
  
  CREATE TABLE "content_pages_blocks_image_text" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"body" jsonb,
  	"image_id" integer,
  	"image_side" "enum_content_pages_blocks_image_text_image_side" DEFAULT 'right',
  	"block_name" varchar
  );
  
  CREATE TABLE "content_pages_blocks_cards_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"body" varchar,
  	"image_id" integer,
  	"url" varchar
  );
  
  CREATE TABLE "content_pages_blocks_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "content_pages_blocks_call_to_action" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"body" varchar,
  	"label" varchar,
  	"url" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "content_pages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"render_mode" "enum_content_pages_render_mode" DEFAULT 'prototype',
  	"prototype_file" varchar,
  	"navigation_label" varchar,
  	"summary" varchar,
  	"hero_eyebrow" varchar,
  	"hero_heading" varchar,
  	"hero_body" varchar,
  	"hero_image_id" integer,
  	"hero_primary_label" varchar,
  	"hero_primary_url" varchar,
  	"hero_secondary_label" varchar,
  	"hero_secondary_url" varchar,
  	"home_content_schedule_heading" varchar,
  	"home_content_services_heading" varchar,
  	"home_content_services_body" varchar,
  	"home_content_intakes_eyebrow" varchar,
  	"home_content_intakes_heading" varchar,
  	"home_content_steps_heading" varchar,
  	"home_content_disciplines_eyebrow" varchar,
  	"home_content_disciplines_heading" varchar,
  	"home_content_disciplines_body" varchar,
  	"home_content_trust_eyebrow" varchar,
  	"home_content_trust_heading" varchar,
  	"home_content_trust_body" varchar,
  	"home_content_cta_heading" varchar,
  	"home_content_cta_body" varchar,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"seo_image_id" integer,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_content_pages_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_content_pages_v_version_copy_overrides" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"target" "enum__content_pages_v_version_copy_overrides_target" DEFAULT 'h2',
  	"index" numeric DEFAULT 0,
  	"content" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_content_pages_v_version_home_content_services" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_content_pages_v_version_home_content_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"number" varchar,
  	"title" varchar,
  	"body" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_content_pages_v_version_home_content_disciplines" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"body" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_content_pages_v_version_home_content_countries" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_hero_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_hero" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"eyebrow" varchar,
  	"title" varchar,
  	"lead" varchar,
  	"image_id" integer,
  	"variant" "enum__content_pages_v_blocks_hero_variant",
  	"hidden" boolean DEFAULT false,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_stats_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"value" varchar,
  	"label" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_stats" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"hidden" boolean DEFAULT false,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_card_grid_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"body" varchar,
  	"image_id" integer,
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_card_grid" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"category" varchar,
  	"hidden" boolean DEFAULT false,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_steps_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"number" varchar,
  	"title" varchar,
  	"body" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"hidden" boolean DEFAULT false,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_next_intakes" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"limit" numeric DEFAULT 3,
  	"hidden" boolean DEFAULT false,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_disciplines_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"body" varchar,
  	"image_id" integer,
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_disciplines" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"hidden" boolean DEFAULT false,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_clients_strip" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"hidden" boolean DEFAULT false,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_testimonials" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"hidden" boolean DEFAULT false,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_split" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"body" jsonb,
  	"image_id" integer,
  	"image_side" "enum__content_pages_v_blocks_split_image_side",
  	"hidden" boolean DEFAULT false,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_timeline_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"year" varchar,
  	"title" varchar,
  	"body" varchar,
  	"image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_timeline" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"hidden" boolean DEFAULT false,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_team" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"hidden" boolean DEFAULT false,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_faq_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"question" varchar,
  	"answer" jsonb,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_faq" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"hidden" boolean DEFAULT false,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_policy_sections_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"body" jsonb,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_policy_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"hidden" boolean DEFAULT false,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_form_embed" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"form_type" "enum__content_pages_v_blocks_form_embed_form_type",
  	"hidden" boolean DEFAULT false,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_cta_band_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_cta_band" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"body" varchar,
  	"image_id" integer,
  	"hidden" boolean DEFAULT false,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_text" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"body" jsonb,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_image_text" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"body" jsonb,
  	"image_id" integer,
  	"image_side" "enum__content_pages_v_blocks_image_text_image_side" DEFAULT 'right',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_cards_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"body" varchar,
  	"image_id" integer,
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_content_pages_v_blocks_call_to_action" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"body" varchar,
  	"label" varchar,
  	"url" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_content_pages_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_render_mode" "enum__content_pages_v_version_render_mode" DEFAULT 'prototype',
  	"version_prototype_file" varchar,
  	"version_navigation_label" varchar,
  	"version_summary" varchar,
  	"version_hero_eyebrow" varchar,
  	"version_hero_heading" varchar,
  	"version_hero_body" varchar,
  	"version_hero_image_id" integer,
  	"version_hero_primary_label" varchar,
  	"version_hero_primary_url" varchar,
  	"version_hero_secondary_label" varchar,
  	"version_hero_secondary_url" varchar,
  	"version_home_content_schedule_heading" varchar,
  	"version_home_content_services_heading" varchar,
  	"version_home_content_services_body" varchar,
  	"version_home_content_intakes_eyebrow" varchar,
  	"version_home_content_intakes_heading" varchar,
  	"version_home_content_steps_heading" varchar,
  	"version_home_content_disciplines_eyebrow" varchar,
  	"version_home_content_disciplines_heading" varchar,
  	"version_home_content_disciplines_body" varchar,
  	"version_home_content_trust_eyebrow" varchar,
  	"version_home_content_trust_heading" varchar,
  	"version_home_content_trust_body" varchar,
  	"version_home_content_cta_heading" varchar,
  	"version_home_content_cta_body" varchar,
  	"version_seo_title" varchar,
  	"version_seo_description" varchar,
  	"version_seo_image_id" integer,
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_meta_image_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__content_pages_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "courses_outcomes" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"outcome" varchar NOT NULL
  );
  
  CREATE TABLE "courses_delivery_modes" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_courses_delivery_modes",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "courses" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"featured_on_home" boolean DEFAULT false,
  	"title" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"category" "enum_courses_category" NOT NULL,
  	"summary" varchar NOT NULL,
  	"description" jsonb,
  	"fee" numeric,
  	"duration" varchar,
  	"image_id" integer,
  	"active" boolean DEFAULT true,
  	"sort_order" numeric DEFAULT 0,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "courses_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "intakes_daily_plan" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"day" varchar NOT NULL,
  	"date_label" varchar,
  	"topic" varchar NOT NULL
  );
  
  CREATE TABLE "intakes_included" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"description" varchar
  );
  
  CREATE TABLE "intakes_booking_policies" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"policy" varchar NOT NULL
  );
  
  CREATE TABLE "intakes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar,
  	"name" varchar NOT NULL,
  	"starts_at" timestamp(3) with time zone NOT NULL,
  	"ends_at" timestamp(3) with time zone,
  	"registration_deadline" timestamp(3) with time zone,
  	"code" varchar,
  	"category" varchar,
  	"venue" varchar,
  	"partner_label" varchar,
  	"hours" varchar,
  	"duration" varchar,
  	"overview" varchar,
  	"audience" varchar,
  	"requirements" varchar,
  	"hero_image_id" integer,
  	"fee" numeric,
  	"currency" "enum_intakes_currency" DEFAULT 'KES',
  	"seat_limit" numeric,
  	"status" "enum_intakes_status" DEFAULT 'open' NOT NULL,
  	"published" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "intakes_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"courses_id" integer
  );
  
  CREATE TABLE "students_access_log" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"changed_by_id" integer,
  	"changed_at" timestamp(3) with time zone,
  	"changes" jsonb
  );
  
  CREATE TABLE "students" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"full_name" varchar NOT NULL,
  	"email" varchar NOT NULL,
  	"phone" varchar,
  	"status" "enum_students_status" DEFAULT 'active' NOT NULL,
  	"student_number" varchar,
  	"organization" varchar,
  	"country" varchar,
  	"user_id" integer,
  	"notes" varchar,
  	"access_portal_access" "enum_students_access_portal_access" DEFAULT 'none',
  	"access_access_expires_at" timestamp(3) with time zone,
  	"access_can_book_classes" boolean DEFAULT true,
  	"access_can_download_certificates" boolean DEFAULT true,
  	"access_balance_due" numeric DEFAULT 0,
  	"access_access_notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "students_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"courses_id" integer,
  	"course_resources_id" integer
  );
  
  CREATE TABLE "enrollments" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"source" "enum_enrollments_source" DEFAULT 'staff',
  	"application_id" integer,
  	"student_id" integer NOT NULL,
  	"intake_id" integer NOT NULL,
  	"status" "enum_enrollments_status" DEFAULT 'confirmed',
  	"trainer" varchar,
  	"joining_instructions" varchar,
  	"what_to_bring" varchar,
  	"attendance" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "course_resources" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"description" varchar,
  	"course_id" integer NOT NULL,
  	"file_id" integer,
  	"external_url" varchar,
  	"resource_type" "enum_course_resources_resource_type" DEFAULT 'document',
  	"published" boolean DEFAULT false,
  	"sort_order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "announcements" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"audience" "enum_announcements_audience" DEFAULT 'all',
  	"course_id" integer,
  	"title" varchar NOT NULL,
  	"message" varchar NOT NULL,
  	"intake_id" integer,
  	"posted_at" timestamp(3) with time zone,
  	"published" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payments" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"application_id" integer,
  	"mpesa_code" varchar,
  	"confirmed_by_id" integer,
  	"reference" varchar NOT NULL,
  	"student_id" integer NOT NULL,
  	"intake_id" integer,
  	"amount" numeric NOT NULL,
  	"currency" varchar DEFAULT 'KES',
  	"method" "enum_payments_method",
  	"status" "enum_payments_status" DEFAULT 'pending' NOT NULL,
  	"paid_at" timestamp(3) with time zone,
  	"receipt_id" integer,
  	"notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "certificates" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"code" varchar NOT NULL,
  	"student_id" integer NOT NULL,
  	"course_id" integer NOT NULL,
  	"issued_at" timestamp(3) with time zone NOT NULL,
  	"certificate_file_id" integer,
  	"status" "enum_certificates_status" DEFAULT 'valid',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "enquiries" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"type" "enum_enquiries_type" DEFAULT 'general',
  	"organization" varchar,
  	"trainee_count" numeric,
  	"site_location" varchar,
  	"name" varchar NOT NULL,
  	"email" varchar NOT NULL,
  	"phone" varchar,
  	"topic" varchar,
  	"message" varchar NOT NULL,
  	"status" "enum_enquiries_status" DEFAULT 'new',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "enquiries_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "applications_trainees" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"full_name" varchar NOT NULL,
  	"email" varchar NOT NULL,
  	"phone" varchar
  );
  
  CREATE TABLE "applications" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"reference" varchar,
  	"mpesa_code" varchar,
  	"mpesa_submitted_at" timestamp(3) with time zone,
  	"student_id" integer,
  	"confirmed_by_id" integer,
  	"confirmed_at" timestamp(3) with time zone,
  	"email_log" jsonb,
  	"applicant_name" varchar NOT NULL,
  	"email" varchar NOT NULL,
  	"phone" varchar NOT NULL,
  	"country" varchar,
  	"organization" varchar,
  	"trainee_count" numeric DEFAULT 1,
  	"referral_source" varchar,
  	"intake_id" integer NOT NULL,
  	"agreed_to_policies" boolean DEFAULT false NOT NULL,
  	"payment_method" "enum_applications_payment_method",
  	"payment_status" "enum_applications_payment_status" DEFAULT 'pending',
  	"status" "enum_applications_status" DEFAULT 'new',
  	"notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "redirects" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"from" varchar NOT NULL,
  	"to_type" "enum_redirects_to_type" DEFAULT 'reference',
  	"to_url" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "redirects_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"content_pages_id" integer,
  	"courses_id" integer
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"files_id" integer,
  	"testimonials_id" integer,
  	"clients_id" integer,
  	"team_members_id" integer,
  	"users_id" integer,
  	"media_id" integer,
  	"content_pages_id" integer,
  	"courses_id" integer,
  	"intakes_id" integer,
  	"students_id" integer,
  	"enrollments_id" integer,
  	"course_resources_id" integer,
  	"announcements_id" integer,
  	"payments_id" integer,
  	"certificates_id" integer,
  	"enquiries_id" integer,
  	"applications_id" integer,
  	"redirects_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "staff_emails" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"email" varchar NOT NULL
  );
  
  CREATE TABLE "site_settings_footer_columns_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar
  );
  
  CREATE TABLE "site_settings_footer_columns" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar
  );
  
  CREATE TABLE "site_settings_legal_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar
  );
  
  CREATE TABLE "site_settings_navigation" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"url" varchar NOT NULL
  );
  
  CREATE TABLE "site_settings_social_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar
  );
  
  CREATE TABLE "site_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"payment_instructions_mpesa_type" "enum_site_settings_payment_instructions_mpesa_type" DEFAULT 'phone',
  	"payment_instructions_mpesa_number" varchar,
  	"payment_instructions_mpesa_account_name" varchar,
  	"payment_instructions_account_reference_hint" varchar,
  	"payment_instructions_instructions_rich_text" jsonb,
  	"payment_instructions_confirmation_window_hours" numeric DEFAULT 24,
  	"email_settings_from_name" varchar,
  	"email_settings_from_email" varchar,
  	"email_settings_reply_to" varchar,
  	"announcement_bar_text" varchar,
  	"announcement_bar_link" varchar,
  	"announcement_bar_enabled" boolean,
  	"brand_name" varchar DEFAULT 'Kenvision Techniks' NOT NULL,
  	"logo_id" integer,
  	"logo_light_id" integer,
  	"contact_email" varchar,
  	"phone" varchar,
  	"training_email" varchar,
  	"training_phone" varchar,
  	"address" varchar,
  	"social_handle" varchar,
  	"copyright_text" varchar,
  	"footer_text" varchar,
  	"default_seo_title" varchar,
  	"default_seo_description" varchar,
  	"default_seo_share_image_id" integer,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "testimonials" ADD CONSTRAINT "testimonials_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "clients" ADD CONSTRAINT "clients_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "team_members" ADD CONSTRAINT "team_members_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users" ADD CONSTRAINT "users_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "content_pages_copy_overrides" ADD CONSTRAINT "content_pages_copy_overrides_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_home_content_services" ADD CONSTRAINT "content_pages_home_content_services_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_home_content_steps" ADD CONSTRAINT "content_pages_home_content_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_home_content_disciplines" ADD CONSTRAINT "content_pages_home_content_disciplines_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_home_content_countries" ADD CONSTRAINT "content_pages_home_content_countries_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_hero_links" ADD CONSTRAINT "content_pages_blocks_hero_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages_blocks_hero"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_hero" ADD CONSTRAINT "content_pages_blocks_hero_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_hero" ADD CONSTRAINT "content_pages_blocks_hero_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_stats_items" ADD CONSTRAINT "content_pages_blocks_stats_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages_blocks_stats"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_stats" ADD CONSTRAINT "content_pages_blocks_stats_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_card_grid_cards" ADD CONSTRAINT "content_pages_blocks_card_grid_cards_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_card_grid_cards" ADD CONSTRAINT "content_pages_blocks_card_grid_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages_blocks_card_grid"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_card_grid" ADD CONSTRAINT "content_pages_blocks_card_grid_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_steps_items" ADD CONSTRAINT "content_pages_blocks_steps_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages_blocks_steps"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_steps" ADD CONSTRAINT "content_pages_blocks_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_next_intakes" ADD CONSTRAINT "content_pages_blocks_next_intakes_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_disciplines_items" ADD CONSTRAINT "content_pages_blocks_disciplines_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_disciplines_items" ADD CONSTRAINT "content_pages_blocks_disciplines_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages_blocks_disciplines"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_disciplines" ADD CONSTRAINT "content_pages_blocks_disciplines_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_clients_strip" ADD CONSTRAINT "content_pages_blocks_clients_strip_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_testimonials" ADD CONSTRAINT "content_pages_blocks_testimonials_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_split" ADD CONSTRAINT "content_pages_blocks_split_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_split" ADD CONSTRAINT "content_pages_blocks_split_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_timeline_items" ADD CONSTRAINT "content_pages_blocks_timeline_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_timeline_items" ADD CONSTRAINT "content_pages_blocks_timeline_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages_blocks_timeline"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_timeline" ADD CONSTRAINT "content_pages_blocks_timeline_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_team" ADD CONSTRAINT "content_pages_blocks_team_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_faq_items" ADD CONSTRAINT "content_pages_blocks_faq_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages_blocks_faq"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_faq" ADD CONSTRAINT "content_pages_blocks_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_policy_sections_items" ADD CONSTRAINT "content_pages_blocks_policy_sections_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages_blocks_policy_sections"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_policy_sections" ADD CONSTRAINT "content_pages_blocks_policy_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_form_embed" ADD CONSTRAINT "content_pages_blocks_form_embed_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_cta_band_links" ADD CONSTRAINT "content_pages_blocks_cta_band_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages_blocks_cta_band"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_cta_band" ADD CONSTRAINT "content_pages_blocks_cta_band_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_cta_band" ADD CONSTRAINT "content_pages_blocks_cta_band_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_text" ADD CONSTRAINT "content_pages_blocks_text_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_image_text" ADD CONSTRAINT "content_pages_blocks_image_text_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_image_text" ADD CONSTRAINT "content_pages_blocks_image_text_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_cards_cards" ADD CONSTRAINT "content_pages_blocks_cards_cards_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_cards_cards" ADD CONSTRAINT "content_pages_blocks_cards_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages_blocks_cards"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_cards" ADD CONSTRAINT "content_pages_blocks_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages_blocks_call_to_action" ADD CONSTRAINT "content_pages_blocks_call_to_action_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "content_pages" ADD CONSTRAINT "content_pages_hero_image_id_media_id_fk" FOREIGN KEY ("hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "content_pages" ADD CONSTRAINT "content_pages_seo_image_id_media_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "content_pages" ADD CONSTRAINT "content_pages_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_content_pages_v_version_copy_overrides" ADD CONSTRAINT "_content_pages_v_version_copy_overrides_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_version_home_content_services" ADD CONSTRAINT "_content_pages_v_version_home_content_services_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_version_home_content_steps" ADD CONSTRAINT "_content_pages_v_version_home_content_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_version_home_content_disciplines" ADD CONSTRAINT "_content_pages_v_version_home_content_disciplines_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_version_home_content_countries" ADD CONSTRAINT "_content_pages_v_version_home_content_countries_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_hero_links" ADD CONSTRAINT "_content_pages_v_blocks_hero_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v_blocks_hero"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_hero" ADD CONSTRAINT "_content_pages_v_blocks_hero_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_hero" ADD CONSTRAINT "_content_pages_v_blocks_hero_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_stats_items" ADD CONSTRAINT "_content_pages_v_blocks_stats_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v_blocks_stats"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_stats" ADD CONSTRAINT "_content_pages_v_blocks_stats_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_card_grid_cards" ADD CONSTRAINT "_content_pages_v_blocks_card_grid_cards_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_card_grid_cards" ADD CONSTRAINT "_content_pages_v_blocks_card_grid_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v_blocks_card_grid"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_card_grid" ADD CONSTRAINT "_content_pages_v_blocks_card_grid_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_steps_items" ADD CONSTRAINT "_content_pages_v_blocks_steps_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v_blocks_steps"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_steps" ADD CONSTRAINT "_content_pages_v_blocks_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_next_intakes" ADD CONSTRAINT "_content_pages_v_blocks_next_intakes_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_disciplines_items" ADD CONSTRAINT "_content_pages_v_blocks_disciplines_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_disciplines_items" ADD CONSTRAINT "_content_pages_v_blocks_disciplines_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v_blocks_disciplines"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_disciplines" ADD CONSTRAINT "_content_pages_v_blocks_disciplines_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_clients_strip" ADD CONSTRAINT "_content_pages_v_blocks_clients_strip_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_testimonials" ADD CONSTRAINT "_content_pages_v_blocks_testimonials_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_split" ADD CONSTRAINT "_content_pages_v_blocks_split_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_split" ADD CONSTRAINT "_content_pages_v_blocks_split_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_timeline_items" ADD CONSTRAINT "_content_pages_v_blocks_timeline_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_timeline_items" ADD CONSTRAINT "_content_pages_v_blocks_timeline_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v_blocks_timeline"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_timeline" ADD CONSTRAINT "_content_pages_v_blocks_timeline_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_team" ADD CONSTRAINT "_content_pages_v_blocks_team_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_faq_items" ADD CONSTRAINT "_content_pages_v_blocks_faq_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v_blocks_faq"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_faq" ADD CONSTRAINT "_content_pages_v_blocks_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_policy_sections_items" ADD CONSTRAINT "_content_pages_v_blocks_policy_sections_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v_blocks_policy_sections"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_policy_sections" ADD CONSTRAINT "_content_pages_v_blocks_policy_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_form_embed" ADD CONSTRAINT "_content_pages_v_blocks_form_embed_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_cta_band_links" ADD CONSTRAINT "_content_pages_v_blocks_cta_band_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v_blocks_cta_band"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_cta_band" ADD CONSTRAINT "_content_pages_v_blocks_cta_band_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_cta_band" ADD CONSTRAINT "_content_pages_v_blocks_cta_band_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_text" ADD CONSTRAINT "_content_pages_v_blocks_text_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_image_text" ADD CONSTRAINT "_content_pages_v_blocks_image_text_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_image_text" ADD CONSTRAINT "_content_pages_v_blocks_image_text_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_cards_cards" ADD CONSTRAINT "_content_pages_v_blocks_cards_cards_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_cards_cards" ADD CONSTRAINT "_content_pages_v_blocks_cards_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v_blocks_cards"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_cards" ADD CONSTRAINT "_content_pages_v_blocks_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v_blocks_call_to_action" ADD CONSTRAINT "_content_pages_v_blocks_call_to_action_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_content_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_content_pages_v" ADD CONSTRAINT "_content_pages_v_parent_id_content_pages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."content_pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_content_pages_v" ADD CONSTRAINT "_content_pages_v_version_hero_image_id_media_id_fk" FOREIGN KEY ("version_hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_content_pages_v" ADD CONSTRAINT "_content_pages_v_version_seo_image_id_media_id_fk" FOREIGN KEY ("version_seo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_content_pages_v" ADD CONSTRAINT "_content_pages_v_version_meta_image_id_media_id_fk" FOREIGN KEY ("version_meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "courses_outcomes" ADD CONSTRAINT "courses_outcomes_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "courses_delivery_modes" ADD CONSTRAINT "courses_delivery_modes_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "courses" ADD CONSTRAINT "courses_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "courses" ADD CONSTRAINT "courses_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "courses_texts" ADD CONSTRAINT "courses_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "intakes_daily_plan" ADD CONSTRAINT "intakes_daily_plan_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."intakes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "intakes_included" ADD CONSTRAINT "intakes_included_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."intakes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "intakes_booking_policies" ADD CONSTRAINT "intakes_booking_policies_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."intakes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "intakes" ADD CONSTRAINT "intakes_hero_image_id_media_id_fk" FOREIGN KEY ("hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "intakes_rels" ADD CONSTRAINT "intakes_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."intakes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "intakes_rels" ADD CONSTRAINT "intakes_rels_courses_fk" FOREIGN KEY ("courses_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "students_access_log" ADD CONSTRAINT "students_access_log_changed_by_id_users_id_fk" FOREIGN KEY ("changed_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "students_access_log" ADD CONSTRAINT "students_access_log_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "students" ADD CONSTRAINT "students_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "students_rels" ADD CONSTRAINT "students_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "students_rels" ADD CONSTRAINT "students_rels_courses_fk" FOREIGN KEY ("courses_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "students_rels" ADD CONSTRAINT "students_rels_course_resources_fk" FOREIGN KEY ("course_resources_id") REFERENCES "public"."course_resources"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_application_id_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."applications"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_intake_id_intakes_id_fk" FOREIGN KEY ("intake_id") REFERENCES "public"."intakes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "course_resources" ADD CONSTRAINT "course_resources_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "course_resources" ADD CONSTRAINT "course_resources_file_id_files_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "announcements" ADD CONSTRAINT "announcements_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "announcements" ADD CONSTRAINT "announcements_intake_id_intakes_id_fk" FOREIGN KEY ("intake_id") REFERENCES "public"."intakes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payments" ADD CONSTRAINT "payments_application_id_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."applications"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payments" ADD CONSTRAINT "payments_confirmed_by_id_users_id_fk" FOREIGN KEY ("confirmed_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payments" ADD CONSTRAINT "payments_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payments" ADD CONSTRAINT "payments_intake_id_intakes_id_fk" FOREIGN KEY ("intake_id") REFERENCES "public"."intakes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payments" ADD CONSTRAINT "payments_receipt_id_media_id_fk" FOREIGN KEY ("receipt_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "certificates" ADD CONSTRAINT "certificates_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "certificates" ADD CONSTRAINT "certificates_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "certificates" ADD CONSTRAINT "certificates_certificate_file_id_files_id_fk" FOREIGN KEY ("certificate_file_id") REFERENCES "public"."files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "enquiries_texts" ADD CONSTRAINT "enquiries_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."enquiries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "applications_trainees" ADD CONSTRAINT "applications_trainees_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."applications"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "applications" ADD CONSTRAINT "applications_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "applications" ADD CONSTRAINT "applications_confirmed_by_id_users_id_fk" FOREIGN KEY ("confirmed_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "applications" ADD CONSTRAINT "applications_intake_id_intakes_id_fk" FOREIGN KEY ("intake_id") REFERENCES "public"."intakes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "redirects_rels" ADD CONSTRAINT "redirects_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."redirects"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "redirects_rels" ADD CONSTRAINT "redirects_rels_content_pages_fk" FOREIGN KEY ("content_pages_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "redirects_rels" ADD CONSTRAINT "redirects_rels_courses_fk" FOREIGN KEY ("courses_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_files_fk" FOREIGN KEY ("files_id") REFERENCES "public"."files"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_testimonials_fk" FOREIGN KEY ("testimonials_id") REFERENCES "public"."testimonials"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_clients_fk" FOREIGN KEY ("clients_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_team_members_fk" FOREIGN KEY ("team_members_id") REFERENCES "public"."team_members"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_content_pages_fk" FOREIGN KEY ("content_pages_id") REFERENCES "public"."content_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_courses_fk" FOREIGN KEY ("courses_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_intakes_fk" FOREIGN KEY ("intakes_id") REFERENCES "public"."intakes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_students_fk" FOREIGN KEY ("students_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_enrollments_fk" FOREIGN KEY ("enrollments_id") REFERENCES "public"."enrollments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_course_resources_fk" FOREIGN KEY ("course_resources_id") REFERENCES "public"."course_resources"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_announcements_fk" FOREIGN KEY ("announcements_id") REFERENCES "public"."announcements"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payments_fk" FOREIGN KEY ("payments_id") REFERENCES "public"."payments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_certificates_fk" FOREIGN KEY ("certificates_id") REFERENCES "public"."certificates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_enquiries_fk" FOREIGN KEY ("enquiries_id") REFERENCES "public"."enquiries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_applications_fk" FOREIGN KEY ("applications_id") REFERENCES "public"."applications"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_redirects_fk" FOREIGN KEY ("redirects_id") REFERENCES "public"."redirects"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "staff_emails" ADD CONSTRAINT "staff_emails_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_footer_columns_links" ADD CONSTRAINT "site_settings_footer_columns_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings_footer_columns"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_footer_columns" ADD CONSTRAINT "site_settings_footer_columns_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_legal_links" ADD CONSTRAINT "site_settings_legal_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_navigation" ADD CONSTRAINT "site_settings_navigation_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_social_links" ADD CONSTRAINT "site_settings_social_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_logo_light_id_media_id_fk" FOREIGN KEY ("logo_light_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_default_seo_share_image_id_media_id_fk" FOREIGN KEY ("default_seo_share_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "files_updated_at_idx" ON "files" USING btree ("updated_at");
  CREATE INDEX "files_created_at_idx" ON "files" USING btree ("created_at");
  CREATE UNIQUE INDEX "files_filename_idx" ON "files" USING btree ("filename");
  CREATE INDEX "testimonials_photo_idx" ON "testimonials" USING btree ("photo_id");
  CREATE INDEX "testimonials_updated_at_idx" ON "testimonials" USING btree ("updated_at");
  CREATE INDEX "testimonials_created_at_idx" ON "testimonials" USING btree ("created_at");
  CREATE INDEX "clients_logo_idx" ON "clients" USING btree ("logo_id");
  CREATE INDEX "clients_updated_at_idx" ON "clients" USING btree ("updated_at");
  CREATE INDEX "clients_created_at_idx" ON "clients" USING btree ("created_at");
  CREATE INDEX "team_members_photo_idx" ON "team_members" USING btree ("photo_id");
  CREATE INDEX "team_members_updated_at_idx" ON "team_members" USING btree ("updated_at");
  CREATE INDEX "team_members_created_at_idx" ON "team_members" USING btree ("created_at");
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_student_idx" ON "users" USING btree ("student_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "media_sizes_thumb_sizes_thumb_filename_idx" ON "media" USING btree ("sizes_thumb_filename");
  CREATE INDEX "media_sizes_card_sizes_card_filename_idx" ON "media" USING btree ("sizes_card_filename");
  CREATE INDEX "media_sizes_hero_sizes_hero_filename_idx" ON "media" USING btree ("sizes_hero_filename");
  CREATE INDEX "media_sizes_og_sizes_og_filename_idx" ON "media" USING btree ("sizes_og_filename");
  CREATE INDEX "content_pages_copy_overrides_order_idx" ON "content_pages_copy_overrides" USING btree ("_order");
  CREATE INDEX "content_pages_copy_overrides_parent_id_idx" ON "content_pages_copy_overrides" USING btree ("_parent_id");
  CREATE INDEX "content_pages_home_content_services_order_idx" ON "content_pages_home_content_services" USING btree ("_order");
  CREATE INDEX "content_pages_home_content_services_parent_id_idx" ON "content_pages_home_content_services" USING btree ("_parent_id");
  CREATE INDEX "content_pages_home_content_steps_order_idx" ON "content_pages_home_content_steps" USING btree ("_order");
  CREATE INDEX "content_pages_home_content_steps_parent_id_idx" ON "content_pages_home_content_steps" USING btree ("_parent_id");
  CREATE INDEX "content_pages_home_content_disciplines_order_idx" ON "content_pages_home_content_disciplines" USING btree ("_order");
  CREATE INDEX "content_pages_home_content_disciplines_parent_id_idx" ON "content_pages_home_content_disciplines" USING btree ("_parent_id");
  CREATE INDEX "content_pages_home_content_countries_order_idx" ON "content_pages_home_content_countries" USING btree ("_order");
  CREATE INDEX "content_pages_home_content_countries_parent_id_idx" ON "content_pages_home_content_countries" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_hero_links_order_idx" ON "content_pages_blocks_hero_links" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_hero_links_parent_id_idx" ON "content_pages_blocks_hero_links" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_hero_order_idx" ON "content_pages_blocks_hero" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_hero_parent_id_idx" ON "content_pages_blocks_hero" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_hero_path_idx" ON "content_pages_blocks_hero" USING btree ("_path");
  CREATE INDEX "content_pages_blocks_hero_image_idx" ON "content_pages_blocks_hero" USING btree ("image_id");
  CREATE INDEX "content_pages_blocks_stats_items_order_idx" ON "content_pages_blocks_stats_items" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_stats_items_parent_id_idx" ON "content_pages_blocks_stats_items" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_stats_order_idx" ON "content_pages_blocks_stats" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_stats_parent_id_idx" ON "content_pages_blocks_stats" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_stats_path_idx" ON "content_pages_blocks_stats" USING btree ("_path");
  CREATE INDEX "content_pages_blocks_card_grid_cards_order_idx" ON "content_pages_blocks_card_grid_cards" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_card_grid_cards_parent_id_idx" ON "content_pages_blocks_card_grid_cards" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_card_grid_cards_image_idx" ON "content_pages_blocks_card_grid_cards" USING btree ("image_id");
  CREATE INDEX "content_pages_blocks_card_grid_order_idx" ON "content_pages_blocks_card_grid" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_card_grid_parent_id_idx" ON "content_pages_blocks_card_grid" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_card_grid_path_idx" ON "content_pages_blocks_card_grid" USING btree ("_path");
  CREATE INDEX "content_pages_blocks_steps_items_order_idx" ON "content_pages_blocks_steps_items" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_steps_items_parent_id_idx" ON "content_pages_blocks_steps_items" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_steps_order_idx" ON "content_pages_blocks_steps" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_steps_parent_id_idx" ON "content_pages_blocks_steps" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_steps_path_idx" ON "content_pages_blocks_steps" USING btree ("_path");
  CREATE INDEX "content_pages_blocks_next_intakes_order_idx" ON "content_pages_blocks_next_intakes" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_next_intakes_parent_id_idx" ON "content_pages_blocks_next_intakes" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_next_intakes_path_idx" ON "content_pages_blocks_next_intakes" USING btree ("_path");
  CREATE INDEX "content_pages_blocks_disciplines_items_order_idx" ON "content_pages_blocks_disciplines_items" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_disciplines_items_parent_id_idx" ON "content_pages_blocks_disciplines_items" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_disciplines_items_image_idx" ON "content_pages_blocks_disciplines_items" USING btree ("image_id");
  CREATE INDEX "content_pages_blocks_disciplines_order_idx" ON "content_pages_blocks_disciplines" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_disciplines_parent_id_idx" ON "content_pages_blocks_disciplines" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_disciplines_path_idx" ON "content_pages_blocks_disciplines" USING btree ("_path");
  CREATE INDEX "content_pages_blocks_clients_strip_order_idx" ON "content_pages_blocks_clients_strip" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_clients_strip_parent_id_idx" ON "content_pages_blocks_clients_strip" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_clients_strip_path_idx" ON "content_pages_blocks_clients_strip" USING btree ("_path");
  CREATE INDEX "content_pages_blocks_testimonials_order_idx" ON "content_pages_blocks_testimonials" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_testimonials_parent_id_idx" ON "content_pages_blocks_testimonials" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_testimonials_path_idx" ON "content_pages_blocks_testimonials" USING btree ("_path");
  CREATE INDEX "content_pages_blocks_split_order_idx" ON "content_pages_blocks_split" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_split_parent_id_idx" ON "content_pages_blocks_split" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_split_path_idx" ON "content_pages_blocks_split" USING btree ("_path");
  CREATE INDEX "content_pages_blocks_split_image_idx" ON "content_pages_blocks_split" USING btree ("image_id");
  CREATE INDEX "content_pages_blocks_timeline_items_order_idx" ON "content_pages_blocks_timeline_items" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_timeline_items_parent_id_idx" ON "content_pages_blocks_timeline_items" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_timeline_items_image_idx" ON "content_pages_blocks_timeline_items" USING btree ("image_id");
  CREATE INDEX "content_pages_blocks_timeline_order_idx" ON "content_pages_blocks_timeline" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_timeline_parent_id_idx" ON "content_pages_blocks_timeline" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_timeline_path_idx" ON "content_pages_blocks_timeline" USING btree ("_path");
  CREATE INDEX "content_pages_blocks_team_order_idx" ON "content_pages_blocks_team" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_team_parent_id_idx" ON "content_pages_blocks_team" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_team_path_idx" ON "content_pages_blocks_team" USING btree ("_path");
  CREATE INDEX "content_pages_blocks_faq_items_order_idx" ON "content_pages_blocks_faq_items" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_faq_items_parent_id_idx" ON "content_pages_blocks_faq_items" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_faq_order_idx" ON "content_pages_blocks_faq" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_faq_parent_id_idx" ON "content_pages_blocks_faq" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_faq_path_idx" ON "content_pages_blocks_faq" USING btree ("_path");
  CREATE INDEX "content_pages_blocks_policy_sections_items_order_idx" ON "content_pages_blocks_policy_sections_items" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_policy_sections_items_parent_id_idx" ON "content_pages_blocks_policy_sections_items" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_policy_sections_order_idx" ON "content_pages_blocks_policy_sections" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_policy_sections_parent_id_idx" ON "content_pages_blocks_policy_sections" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_policy_sections_path_idx" ON "content_pages_blocks_policy_sections" USING btree ("_path");
  CREATE INDEX "content_pages_blocks_form_embed_order_idx" ON "content_pages_blocks_form_embed" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_form_embed_parent_id_idx" ON "content_pages_blocks_form_embed" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_form_embed_path_idx" ON "content_pages_blocks_form_embed" USING btree ("_path");
  CREATE INDEX "content_pages_blocks_cta_band_links_order_idx" ON "content_pages_blocks_cta_band_links" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_cta_band_links_parent_id_idx" ON "content_pages_blocks_cta_band_links" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_cta_band_order_idx" ON "content_pages_blocks_cta_band" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_cta_band_parent_id_idx" ON "content_pages_blocks_cta_band" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_cta_band_path_idx" ON "content_pages_blocks_cta_band" USING btree ("_path");
  CREATE INDEX "content_pages_blocks_cta_band_image_idx" ON "content_pages_blocks_cta_band" USING btree ("image_id");
  CREATE INDEX "content_pages_blocks_text_order_idx" ON "content_pages_blocks_text" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_text_parent_id_idx" ON "content_pages_blocks_text" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_text_path_idx" ON "content_pages_blocks_text" USING btree ("_path");
  CREATE INDEX "content_pages_blocks_image_text_order_idx" ON "content_pages_blocks_image_text" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_image_text_parent_id_idx" ON "content_pages_blocks_image_text" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_image_text_path_idx" ON "content_pages_blocks_image_text" USING btree ("_path");
  CREATE INDEX "content_pages_blocks_image_text_image_idx" ON "content_pages_blocks_image_text" USING btree ("image_id");
  CREATE INDEX "content_pages_blocks_cards_cards_order_idx" ON "content_pages_blocks_cards_cards" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_cards_cards_parent_id_idx" ON "content_pages_blocks_cards_cards" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_cards_cards_image_idx" ON "content_pages_blocks_cards_cards" USING btree ("image_id");
  CREATE INDEX "content_pages_blocks_cards_order_idx" ON "content_pages_blocks_cards" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_cards_parent_id_idx" ON "content_pages_blocks_cards" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_cards_path_idx" ON "content_pages_blocks_cards" USING btree ("_path");
  CREATE INDEX "content_pages_blocks_call_to_action_order_idx" ON "content_pages_blocks_call_to_action" USING btree ("_order");
  CREATE INDEX "content_pages_blocks_call_to_action_parent_id_idx" ON "content_pages_blocks_call_to_action" USING btree ("_parent_id");
  CREATE INDEX "content_pages_blocks_call_to_action_path_idx" ON "content_pages_blocks_call_to_action" USING btree ("_path");
  CREATE UNIQUE INDEX "content_pages_slug_idx" ON "content_pages" USING btree ("slug");
  CREATE INDEX "content_pages_hero_hero_image_idx" ON "content_pages" USING btree ("hero_image_id");
  CREATE INDEX "content_pages_seo_seo_image_idx" ON "content_pages" USING btree ("seo_image_id");
  CREATE INDEX "content_pages_meta_meta_image_idx" ON "content_pages" USING btree ("meta_image_id");
  CREATE INDEX "content_pages_updated_at_idx" ON "content_pages" USING btree ("updated_at");
  CREATE INDEX "content_pages_created_at_idx" ON "content_pages" USING btree ("created_at");
  CREATE INDEX "content_pages__status_idx" ON "content_pages" USING btree ("_status");
  CREATE INDEX "_content_pages_v_version_copy_overrides_order_idx" ON "_content_pages_v_version_copy_overrides" USING btree ("_order");
  CREATE INDEX "_content_pages_v_version_copy_overrides_parent_id_idx" ON "_content_pages_v_version_copy_overrides" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_version_home_content_services_order_idx" ON "_content_pages_v_version_home_content_services" USING btree ("_order");
  CREATE INDEX "_content_pages_v_version_home_content_services_parent_id_idx" ON "_content_pages_v_version_home_content_services" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_version_home_content_steps_order_idx" ON "_content_pages_v_version_home_content_steps" USING btree ("_order");
  CREATE INDEX "_content_pages_v_version_home_content_steps_parent_id_idx" ON "_content_pages_v_version_home_content_steps" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_version_home_content_disciplines_order_idx" ON "_content_pages_v_version_home_content_disciplines" USING btree ("_order");
  CREATE INDEX "_content_pages_v_version_home_content_disciplines_parent_id_idx" ON "_content_pages_v_version_home_content_disciplines" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_version_home_content_countries_order_idx" ON "_content_pages_v_version_home_content_countries" USING btree ("_order");
  CREATE INDEX "_content_pages_v_version_home_content_countries_parent_id_idx" ON "_content_pages_v_version_home_content_countries" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_hero_links_order_idx" ON "_content_pages_v_blocks_hero_links" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_hero_links_parent_id_idx" ON "_content_pages_v_blocks_hero_links" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_hero_order_idx" ON "_content_pages_v_blocks_hero" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_hero_parent_id_idx" ON "_content_pages_v_blocks_hero" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_hero_path_idx" ON "_content_pages_v_blocks_hero" USING btree ("_path");
  CREATE INDEX "_content_pages_v_blocks_hero_image_idx" ON "_content_pages_v_blocks_hero" USING btree ("image_id");
  CREATE INDEX "_content_pages_v_blocks_stats_items_order_idx" ON "_content_pages_v_blocks_stats_items" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_stats_items_parent_id_idx" ON "_content_pages_v_blocks_stats_items" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_stats_order_idx" ON "_content_pages_v_blocks_stats" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_stats_parent_id_idx" ON "_content_pages_v_blocks_stats" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_stats_path_idx" ON "_content_pages_v_blocks_stats" USING btree ("_path");
  CREATE INDEX "_content_pages_v_blocks_card_grid_cards_order_idx" ON "_content_pages_v_blocks_card_grid_cards" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_card_grid_cards_parent_id_idx" ON "_content_pages_v_blocks_card_grid_cards" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_card_grid_cards_image_idx" ON "_content_pages_v_blocks_card_grid_cards" USING btree ("image_id");
  CREATE INDEX "_content_pages_v_blocks_card_grid_order_idx" ON "_content_pages_v_blocks_card_grid" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_card_grid_parent_id_idx" ON "_content_pages_v_blocks_card_grid" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_card_grid_path_idx" ON "_content_pages_v_blocks_card_grid" USING btree ("_path");
  CREATE INDEX "_content_pages_v_blocks_steps_items_order_idx" ON "_content_pages_v_blocks_steps_items" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_steps_items_parent_id_idx" ON "_content_pages_v_blocks_steps_items" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_steps_order_idx" ON "_content_pages_v_blocks_steps" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_steps_parent_id_idx" ON "_content_pages_v_blocks_steps" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_steps_path_idx" ON "_content_pages_v_blocks_steps" USING btree ("_path");
  CREATE INDEX "_content_pages_v_blocks_next_intakes_order_idx" ON "_content_pages_v_blocks_next_intakes" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_next_intakes_parent_id_idx" ON "_content_pages_v_blocks_next_intakes" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_next_intakes_path_idx" ON "_content_pages_v_blocks_next_intakes" USING btree ("_path");
  CREATE INDEX "_content_pages_v_blocks_disciplines_items_order_idx" ON "_content_pages_v_blocks_disciplines_items" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_disciplines_items_parent_id_idx" ON "_content_pages_v_blocks_disciplines_items" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_disciplines_items_image_idx" ON "_content_pages_v_blocks_disciplines_items" USING btree ("image_id");
  CREATE INDEX "_content_pages_v_blocks_disciplines_order_idx" ON "_content_pages_v_blocks_disciplines" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_disciplines_parent_id_idx" ON "_content_pages_v_blocks_disciplines" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_disciplines_path_idx" ON "_content_pages_v_blocks_disciplines" USING btree ("_path");
  CREATE INDEX "_content_pages_v_blocks_clients_strip_order_idx" ON "_content_pages_v_blocks_clients_strip" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_clients_strip_parent_id_idx" ON "_content_pages_v_blocks_clients_strip" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_clients_strip_path_idx" ON "_content_pages_v_blocks_clients_strip" USING btree ("_path");
  CREATE INDEX "_content_pages_v_blocks_testimonials_order_idx" ON "_content_pages_v_blocks_testimonials" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_testimonials_parent_id_idx" ON "_content_pages_v_blocks_testimonials" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_testimonials_path_idx" ON "_content_pages_v_blocks_testimonials" USING btree ("_path");
  CREATE INDEX "_content_pages_v_blocks_split_order_idx" ON "_content_pages_v_blocks_split" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_split_parent_id_idx" ON "_content_pages_v_blocks_split" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_split_path_idx" ON "_content_pages_v_blocks_split" USING btree ("_path");
  CREATE INDEX "_content_pages_v_blocks_split_image_idx" ON "_content_pages_v_blocks_split" USING btree ("image_id");
  CREATE INDEX "_content_pages_v_blocks_timeline_items_order_idx" ON "_content_pages_v_blocks_timeline_items" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_timeline_items_parent_id_idx" ON "_content_pages_v_blocks_timeline_items" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_timeline_items_image_idx" ON "_content_pages_v_blocks_timeline_items" USING btree ("image_id");
  CREATE INDEX "_content_pages_v_blocks_timeline_order_idx" ON "_content_pages_v_blocks_timeline" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_timeline_parent_id_idx" ON "_content_pages_v_blocks_timeline" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_timeline_path_idx" ON "_content_pages_v_blocks_timeline" USING btree ("_path");
  CREATE INDEX "_content_pages_v_blocks_team_order_idx" ON "_content_pages_v_blocks_team" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_team_parent_id_idx" ON "_content_pages_v_blocks_team" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_team_path_idx" ON "_content_pages_v_blocks_team" USING btree ("_path");
  CREATE INDEX "_content_pages_v_blocks_faq_items_order_idx" ON "_content_pages_v_blocks_faq_items" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_faq_items_parent_id_idx" ON "_content_pages_v_blocks_faq_items" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_faq_order_idx" ON "_content_pages_v_blocks_faq" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_faq_parent_id_idx" ON "_content_pages_v_blocks_faq" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_faq_path_idx" ON "_content_pages_v_blocks_faq" USING btree ("_path");
  CREATE INDEX "_content_pages_v_blocks_policy_sections_items_order_idx" ON "_content_pages_v_blocks_policy_sections_items" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_policy_sections_items_parent_id_idx" ON "_content_pages_v_blocks_policy_sections_items" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_policy_sections_order_idx" ON "_content_pages_v_blocks_policy_sections" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_policy_sections_parent_id_idx" ON "_content_pages_v_blocks_policy_sections" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_policy_sections_path_idx" ON "_content_pages_v_blocks_policy_sections" USING btree ("_path");
  CREATE INDEX "_content_pages_v_blocks_form_embed_order_idx" ON "_content_pages_v_blocks_form_embed" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_form_embed_parent_id_idx" ON "_content_pages_v_blocks_form_embed" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_form_embed_path_idx" ON "_content_pages_v_blocks_form_embed" USING btree ("_path");
  CREATE INDEX "_content_pages_v_blocks_cta_band_links_order_idx" ON "_content_pages_v_blocks_cta_band_links" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_cta_band_links_parent_id_idx" ON "_content_pages_v_blocks_cta_band_links" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_cta_band_order_idx" ON "_content_pages_v_blocks_cta_band" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_cta_band_parent_id_idx" ON "_content_pages_v_blocks_cta_band" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_cta_band_path_idx" ON "_content_pages_v_blocks_cta_band" USING btree ("_path");
  CREATE INDEX "_content_pages_v_blocks_cta_band_image_idx" ON "_content_pages_v_blocks_cta_band" USING btree ("image_id");
  CREATE INDEX "_content_pages_v_blocks_text_order_idx" ON "_content_pages_v_blocks_text" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_text_parent_id_idx" ON "_content_pages_v_blocks_text" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_text_path_idx" ON "_content_pages_v_blocks_text" USING btree ("_path");
  CREATE INDEX "_content_pages_v_blocks_image_text_order_idx" ON "_content_pages_v_blocks_image_text" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_image_text_parent_id_idx" ON "_content_pages_v_blocks_image_text" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_image_text_path_idx" ON "_content_pages_v_blocks_image_text" USING btree ("_path");
  CREATE INDEX "_content_pages_v_blocks_image_text_image_idx" ON "_content_pages_v_blocks_image_text" USING btree ("image_id");
  CREATE INDEX "_content_pages_v_blocks_cards_cards_order_idx" ON "_content_pages_v_blocks_cards_cards" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_cards_cards_parent_id_idx" ON "_content_pages_v_blocks_cards_cards" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_cards_cards_image_idx" ON "_content_pages_v_blocks_cards_cards" USING btree ("image_id");
  CREATE INDEX "_content_pages_v_blocks_cards_order_idx" ON "_content_pages_v_blocks_cards" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_cards_parent_id_idx" ON "_content_pages_v_blocks_cards" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_cards_path_idx" ON "_content_pages_v_blocks_cards" USING btree ("_path");
  CREATE INDEX "_content_pages_v_blocks_call_to_action_order_idx" ON "_content_pages_v_blocks_call_to_action" USING btree ("_order");
  CREATE INDEX "_content_pages_v_blocks_call_to_action_parent_id_idx" ON "_content_pages_v_blocks_call_to_action" USING btree ("_parent_id");
  CREATE INDEX "_content_pages_v_blocks_call_to_action_path_idx" ON "_content_pages_v_blocks_call_to_action" USING btree ("_path");
  CREATE INDEX "_content_pages_v_parent_idx" ON "_content_pages_v" USING btree ("parent_id");
  CREATE INDEX "_content_pages_v_version_version_slug_idx" ON "_content_pages_v" USING btree ("version_slug");
  CREATE INDEX "_content_pages_v_version_hero_version_hero_image_idx" ON "_content_pages_v" USING btree ("version_hero_image_id");
  CREATE INDEX "_content_pages_v_version_seo_version_seo_image_idx" ON "_content_pages_v" USING btree ("version_seo_image_id");
  CREATE INDEX "_content_pages_v_version_meta_version_meta_image_idx" ON "_content_pages_v" USING btree ("version_meta_image_id");
  CREATE INDEX "_content_pages_v_version_version_updated_at_idx" ON "_content_pages_v" USING btree ("version_updated_at");
  CREATE INDEX "_content_pages_v_version_version_created_at_idx" ON "_content_pages_v" USING btree ("version_created_at");
  CREATE INDEX "_content_pages_v_version_version__status_idx" ON "_content_pages_v" USING btree ("version__status");
  CREATE INDEX "_content_pages_v_created_at_idx" ON "_content_pages_v" USING btree ("created_at");
  CREATE INDEX "_content_pages_v_updated_at_idx" ON "_content_pages_v" USING btree ("updated_at");
  CREATE INDEX "_content_pages_v_latest_idx" ON "_content_pages_v" USING btree ("latest");
  CREATE INDEX "_content_pages_v_autosave_idx" ON "_content_pages_v" USING btree ("autosave");
  CREATE INDEX "courses_outcomes_order_idx" ON "courses_outcomes" USING btree ("_order");
  CREATE INDEX "courses_outcomes_parent_id_idx" ON "courses_outcomes" USING btree ("_parent_id");
  CREATE INDEX "courses_delivery_modes_order_idx" ON "courses_delivery_modes" USING btree ("order");
  CREATE INDEX "courses_delivery_modes_parent_idx" ON "courses_delivery_modes" USING btree ("parent_id");
  CREATE INDEX "courses_title_idx" ON "courses" USING btree ("title");
  CREATE UNIQUE INDEX "courses_slug_idx" ON "courses" USING btree ("slug");
  CREATE INDEX "courses_category_idx" ON "courses" USING btree ("category");
  CREATE INDEX "courses_image_idx" ON "courses" USING btree ("image_id");
  CREATE INDEX "courses_active_idx" ON "courses" USING btree ("active");
  CREATE INDEX "courses_meta_meta_image_idx" ON "courses" USING btree ("meta_image_id");
  CREATE INDEX "courses_updated_at_idx" ON "courses" USING btree ("updated_at");
  CREATE INDEX "courses_created_at_idx" ON "courses" USING btree ("created_at");
  CREATE INDEX "courses_texts_order_parent" ON "courses_texts" USING btree ("order","parent_id");
  CREATE INDEX "intakes_daily_plan_order_idx" ON "intakes_daily_plan" USING btree ("_order");
  CREATE INDEX "intakes_daily_plan_parent_id_idx" ON "intakes_daily_plan" USING btree ("_parent_id");
  CREATE INDEX "intakes_included_order_idx" ON "intakes_included" USING btree ("_order");
  CREATE INDEX "intakes_included_parent_id_idx" ON "intakes_included" USING btree ("_parent_id");
  CREATE INDEX "intakes_booking_policies_order_idx" ON "intakes_booking_policies" USING btree ("_order");
  CREATE INDEX "intakes_booking_policies_parent_id_idx" ON "intakes_booking_policies" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "intakes_slug_idx" ON "intakes" USING btree ("slug");
  CREATE INDEX "intakes_starts_at_idx" ON "intakes" USING btree ("starts_at");
  CREATE INDEX "intakes_code_idx" ON "intakes" USING btree ("code");
  CREATE INDEX "intakes_category_idx" ON "intakes" USING btree ("category");
  CREATE INDEX "intakes_hero_image_idx" ON "intakes" USING btree ("hero_image_id");
  CREATE INDEX "intakes_updated_at_idx" ON "intakes" USING btree ("updated_at");
  CREATE INDEX "intakes_created_at_idx" ON "intakes" USING btree ("created_at");
  CREATE INDEX "intakes_rels_order_idx" ON "intakes_rels" USING btree ("order");
  CREATE INDEX "intakes_rels_parent_idx" ON "intakes_rels" USING btree ("parent_id");
  CREATE INDEX "intakes_rels_path_idx" ON "intakes_rels" USING btree ("path");
  CREATE INDEX "intakes_rels_courses_id_idx" ON "intakes_rels" USING btree ("courses_id");
  CREATE INDEX "students_access_log_order_idx" ON "students_access_log" USING btree ("_order");
  CREATE INDEX "students_access_log_parent_id_idx" ON "students_access_log" USING btree ("_parent_id");
  CREATE INDEX "students_access_log_changed_by_idx" ON "students_access_log" USING btree ("changed_by_id");
  CREATE INDEX "students_full_name_idx" ON "students" USING btree ("full_name");
  CREATE UNIQUE INDEX "students_email_idx" ON "students" USING btree ("email");
  CREATE UNIQUE INDEX "students_student_number_idx" ON "students" USING btree ("student_number");
  CREATE INDEX "students_user_idx" ON "students" USING btree ("user_id");
  CREATE INDEX "students_updated_at_idx" ON "students" USING btree ("updated_at");
  CREATE INDEX "students_created_at_idx" ON "students" USING btree ("created_at");
  CREATE INDEX "students_rels_order_idx" ON "students_rels" USING btree ("order");
  CREATE INDEX "students_rels_parent_idx" ON "students_rels" USING btree ("parent_id");
  CREATE INDEX "students_rels_path_idx" ON "students_rels" USING btree ("path");
  CREATE INDEX "students_rels_courses_id_idx" ON "students_rels" USING btree ("courses_id");
  CREATE INDEX "students_rels_course_resources_id_idx" ON "students_rels" USING btree ("course_resources_id");
  CREATE INDEX "enrollments_application_idx" ON "enrollments" USING btree ("application_id");
  CREATE INDEX "enrollments_student_idx" ON "enrollments" USING btree ("student_id");
  CREATE INDEX "enrollments_intake_idx" ON "enrollments" USING btree ("intake_id");
  CREATE INDEX "enrollments_updated_at_idx" ON "enrollments" USING btree ("updated_at");
  CREATE INDEX "enrollments_created_at_idx" ON "enrollments" USING btree ("created_at");
  CREATE INDEX "course_resources_course_idx" ON "course_resources" USING btree ("course_id");
  CREATE INDEX "course_resources_file_idx" ON "course_resources" USING btree ("file_id");
  CREATE INDEX "course_resources_updated_at_idx" ON "course_resources" USING btree ("updated_at");
  CREATE INDEX "course_resources_created_at_idx" ON "course_resources" USING btree ("created_at");
  CREATE INDEX "announcements_course_idx" ON "announcements" USING btree ("course_id");
  CREATE INDEX "announcements_intake_idx" ON "announcements" USING btree ("intake_id");
  CREATE INDEX "announcements_updated_at_idx" ON "announcements" USING btree ("updated_at");
  CREATE INDEX "announcements_created_at_idx" ON "announcements" USING btree ("created_at");
  CREATE UNIQUE INDEX "payments_application_idx" ON "payments" USING btree ("application_id");
  CREATE UNIQUE INDEX "payments_mpesa_code_idx" ON "payments" USING btree ("mpesa_code");
  CREATE INDEX "payments_confirmed_by_idx" ON "payments" USING btree ("confirmed_by_id");
  CREATE UNIQUE INDEX "payments_reference_idx" ON "payments" USING btree ("reference");
  CREATE INDEX "payments_student_idx" ON "payments" USING btree ("student_id");
  CREATE INDEX "payments_intake_idx" ON "payments" USING btree ("intake_id");
  CREATE INDEX "payments_receipt_idx" ON "payments" USING btree ("receipt_id");
  CREATE INDEX "payments_updated_at_idx" ON "payments" USING btree ("updated_at");
  CREATE INDEX "payments_created_at_idx" ON "payments" USING btree ("created_at");
  CREATE UNIQUE INDEX "certificates_code_idx" ON "certificates" USING btree ("code");
  CREATE INDEX "certificates_student_idx" ON "certificates" USING btree ("student_id");
  CREATE INDEX "certificates_course_idx" ON "certificates" USING btree ("course_id");
  CREATE INDEX "certificates_certificate_file_idx" ON "certificates" USING btree ("certificate_file_id");
  CREATE INDEX "certificates_updated_at_idx" ON "certificates" USING btree ("updated_at");
  CREATE INDEX "certificates_created_at_idx" ON "certificates" USING btree ("created_at");
  CREATE INDEX "enquiries_updated_at_idx" ON "enquiries" USING btree ("updated_at");
  CREATE INDEX "enquiries_created_at_idx" ON "enquiries" USING btree ("created_at");
  CREATE INDEX "enquiries_texts_order_parent" ON "enquiries_texts" USING btree ("order","parent_id");
  CREATE INDEX "applications_trainees_order_idx" ON "applications_trainees" USING btree ("_order");
  CREATE INDEX "applications_trainees_parent_id_idx" ON "applications_trainees" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "applications_reference_idx" ON "applications" USING btree ("reference");
  CREATE INDEX "applications_mpesa_code_idx" ON "applications" USING btree ("mpesa_code");
  CREATE INDEX "applications_student_idx" ON "applications" USING btree ("student_id");
  CREATE INDEX "applications_confirmed_by_idx" ON "applications" USING btree ("confirmed_by_id");
  CREATE INDEX "applications_email_idx" ON "applications" USING btree ("email");
  CREATE INDEX "applications_intake_idx" ON "applications" USING btree ("intake_id");
  CREATE INDEX "applications_updated_at_idx" ON "applications" USING btree ("updated_at");
  CREATE INDEX "applications_created_at_idx" ON "applications" USING btree ("created_at");
  CREATE UNIQUE INDEX "redirects_from_idx" ON "redirects" USING btree ("from");
  CREATE INDEX "redirects_updated_at_idx" ON "redirects" USING btree ("updated_at");
  CREATE INDEX "redirects_created_at_idx" ON "redirects" USING btree ("created_at");
  CREATE INDEX "redirects_rels_order_idx" ON "redirects_rels" USING btree ("order");
  CREATE INDEX "redirects_rels_parent_idx" ON "redirects_rels" USING btree ("parent_id");
  CREATE INDEX "redirects_rels_path_idx" ON "redirects_rels" USING btree ("path");
  CREATE INDEX "redirects_rels_content_pages_id_idx" ON "redirects_rels" USING btree ("content_pages_id");
  CREATE INDEX "redirects_rels_courses_id_idx" ON "redirects_rels" USING btree ("courses_id");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_files_id_idx" ON "payload_locked_documents_rels" USING btree ("files_id");
  CREATE INDEX "payload_locked_documents_rels_testimonials_id_idx" ON "payload_locked_documents_rels" USING btree ("testimonials_id");
  CREATE INDEX "payload_locked_documents_rels_clients_id_idx" ON "payload_locked_documents_rels" USING btree ("clients_id");
  CREATE INDEX "payload_locked_documents_rels_team_members_id_idx" ON "payload_locked_documents_rels" USING btree ("team_members_id");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_content_pages_id_idx" ON "payload_locked_documents_rels" USING btree ("content_pages_id");
  CREATE INDEX "payload_locked_documents_rels_courses_id_idx" ON "payload_locked_documents_rels" USING btree ("courses_id");
  CREATE INDEX "payload_locked_documents_rels_intakes_id_idx" ON "payload_locked_documents_rels" USING btree ("intakes_id");
  CREATE INDEX "payload_locked_documents_rels_students_id_idx" ON "payload_locked_documents_rels" USING btree ("students_id");
  CREATE INDEX "payload_locked_documents_rels_enrollments_id_idx" ON "payload_locked_documents_rels" USING btree ("enrollments_id");
  CREATE INDEX "payload_locked_documents_rels_course_resources_id_idx" ON "payload_locked_documents_rels" USING btree ("course_resources_id");
  CREATE INDEX "payload_locked_documents_rels_announcements_id_idx" ON "payload_locked_documents_rels" USING btree ("announcements_id");
  CREATE INDEX "payload_locked_documents_rels_payments_id_idx" ON "payload_locked_documents_rels" USING btree ("payments_id");
  CREATE INDEX "payload_locked_documents_rels_certificates_id_idx" ON "payload_locked_documents_rels" USING btree ("certificates_id");
  CREATE INDEX "payload_locked_documents_rels_enquiries_id_idx" ON "payload_locked_documents_rels" USING btree ("enquiries_id");
  CREATE INDEX "payload_locked_documents_rels_applications_id_idx" ON "payload_locked_documents_rels" USING btree ("applications_id");
  CREATE INDEX "payload_locked_documents_rels_redirects_id_idx" ON "payload_locked_documents_rels" USING btree ("redirects_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "staff_emails_order_idx" ON "staff_emails" USING btree ("_order");
  CREATE INDEX "staff_emails_parent_id_idx" ON "staff_emails" USING btree ("_parent_id");
  CREATE INDEX "site_settings_footer_columns_links_order_idx" ON "site_settings_footer_columns_links" USING btree ("_order");
  CREATE INDEX "site_settings_footer_columns_links_parent_id_idx" ON "site_settings_footer_columns_links" USING btree ("_parent_id");
  CREATE INDEX "site_settings_footer_columns_order_idx" ON "site_settings_footer_columns" USING btree ("_order");
  CREATE INDEX "site_settings_footer_columns_parent_id_idx" ON "site_settings_footer_columns" USING btree ("_parent_id");
  CREATE INDEX "site_settings_legal_links_order_idx" ON "site_settings_legal_links" USING btree ("_order");
  CREATE INDEX "site_settings_legal_links_parent_id_idx" ON "site_settings_legal_links" USING btree ("_parent_id");
  CREATE INDEX "site_settings_navigation_order_idx" ON "site_settings_navigation" USING btree ("_order");
  CREATE INDEX "site_settings_navigation_parent_id_idx" ON "site_settings_navigation" USING btree ("_parent_id");
  CREATE INDEX "site_settings_social_links_order_idx" ON "site_settings_social_links" USING btree ("_order");
  CREATE INDEX "site_settings_social_links_parent_id_idx" ON "site_settings_social_links" USING btree ("_parent_id");
  CREATE INDEX "site_settings_logo_idx" ON "site_settings" USING btree ("logo_id");
  CREATE INDEX "site_settings_logo_light_idx" ON "site_settings" USING btree ("logo_light_id");
  CREATE INDEX "site_settings_default_seo_default_seo_share_image_idx" ON "site_settings" USING btree ("default_seo_share_image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "files" CASCADE;
  DROP TABLE "testimonials" CASCADE;
  DROP TABLE "clients" CASCADE;
  DROP TABLE "team_members" CASCADE;
  DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "content_pages_copy_overrides" CASCADE;
  DROP TABLE "content_pages_home_content_services" CASCADE;
  DROP TABLE "content_pages_home_content_steps" CASCADE;
  DROP TABLE "content_pages_home_content_disciplines" CASCADE;
  DROP TABLE "content_pages_home_content_countries" CASCADE;
  DROP TABLE "content_pages_blocks_hero_links" CASCADE;
  DROP TABLE "content_pages_blocks_hero" CASCADE;
  DROP TABLE "content_pages_blocks_stats_items" CASCADE;
  DROP TABLE "content_pages_blocks_stats" CASCADE;
  DROP TABLE "content_pages_blocks_card_grid_cards" CASCADE;
  DROP TABLE "content_pages_blocks_card_grid" CASCADE;
  DROP TABLE "content_pages_blocks_steps_items" CASCADE;
  DROP TABLE "content_pages_blocks_steps" CASCADE;
  DROP TABLE "content_pages_blocks_next_intakes" CASCADE;
  DROP TABLE "content_pages_blocks_disciplines_items" CASCADE;
  DROP TABLE "content_pages_blocks_disciplines" CASCADE;
  DROP TABLE "content_pages_blocks_clients_strip" CASCADE;
  DROP TABLE "content_pages_blocks_testimonials" CASCADE;
  DROP TABLE "content_pages_blocks_split" CASCADE;
  DROP TABLE "content_pages_blocks_timeline_items" CASCADE;
  DROP TABLE "content_pages_blocks_timeline" CASCADE;
  DROP TABLE "content_pages_blocks_team" CASCADE;
  DROP TABLE "content_pages_blocks_faq_items" CASCADE;
  DROP TABLE "content_pages_blocks_faq" CASCADE;
  DROP TABLE "content_pages_blocks_policy_sections_items" CASCADE;
  DROP TABLE "content_pages_blocks_policy_sections" CASCADE;
  DROP TABLE "content_pages_blocks_form_embed" CASCADE;
  DROP TABLE "content_pages_blocks_cta_band_links" CASCADE;
  DROP TABLE "content_pages_blocks_cta_band" CASCADE;
  DROP TABLE "content_pages_blocks_text" CASCADE;
  DROP TABLE "content_pages_blocks_image_text" CASCADE;
  DROP TABLE "content_pages_blocks_cards_cards" CASCADE;
  DROP TABLE "content_pages_blocks_cards" CASCADE;
  DROP TABLE "content_pages_blocks_call_to_action" CASCADE;
  DROP TABLE "content_pages" CASCADE;
  DROP TABLE "_content_pages_v_version_copy_overrides" CASCADE;
  DROP TABLE "_content_pages_v_version_home_content_services" CASCADE;
  DROP TABLE "_content_pages_v_version_home_content_steps" CASCADE;
  DROP TABLE "_content_pages_v_version_home_content_disciplines" CASCADE;
  DROP TABLE "_content_pages_v_version_home_content_countries" CASCADE;
  DROP TABLE "_content_pages_v_blocks_hero_links" CASCADE;
  DROP TABLE "_content_pages_v_blocks_hero" CASCADE;
  DROP TABLE "_content_pages_v_blocks_stats_items" CASCADE;
  DROP TABLE "_content_pages_v_blocks_stats" CASCADE;
  DROP TABLE "_content_pages_v_blocks_card_grid_cards" CASCADE;
  DROP TABLE "_content_pages_v_blocks_card_grid" CASCADE;
  DROP TABLE "_content_pages_v_blocks_steps_items" CASCADE;
  DROP TABLE "_content_pages_v_blocks_steps" CASCADE;
  DROP TABLE "_content_pages_v_blocks_next_intakes" CASCADE;
  DROP TABLE "_content_pages_v_blocks_disciplines_items" CASCADE;
  DROP TABLE "_content_pages_v_blocks_disciplines" CASCADE;
  DROP TABLE "_content_pages_v_blocks_clients_strip" CASCADE;
  DROP TABLE "_content_pages_v_blocks_testimonials" CASCADE;
  DROP TABLE "_content_pages_v_blocks_split" CASCADE;
  DROP TABLE "_content_pages_v_blocks_timeline_items" CASCADE;
  DROP TABLE "_content_pages_v_blocks_timeline" CASCADE;
  DROP TABLE "_content_pages_v_blocks_team" CASCADE;
  DROP TABLE "_content_pages_v_blocks_faq_items" CASCADE;
  DROP TABLE "_content_pages_v_blocks_faq" CASCADE;
  DROP TABLE "_content_pages_v_blocks_policy_sections_items" CASCADE;
  DROP TABLE "_content_pages_v_blocks_policy_sections" CASCADE;
  DROP TABLE "_content_pages_v_blocks_form_embed" CASCADE;
  DROP TABLE "_content_pages_v_blocks_cta_band_links" CASCADE;
  DROP TABLE "_content_pages_v_blocks_cta_band" CASCADE;
  DROP TABLE "_content_pages_v_blocks_text" CASCADE;
  DROP TABLE "_content_pages_v_blocks_image_text" CASCADE;
  DROP TABLE "_content_pages_v_blocks_cards_cards" CASCADE;
  DROP TABLE "_content_pages_v_blocks_cards" CASCADE;
  DROP TABLE "_content_pages_v_blocks_call_to_action" CASCADE;
  DROP TABLE "_content_pages_v" CASCADE;
  DROP TABLE "courses_outcomes" CASCADE;
  DROP TABLE "courses_delivery_modes" CASCADE;
  DROP TABLE "courses" CASCADE;
  DROP TABLE "courses_texts" CASCADE;
  DROP TABLE "intakes_daily_plan" CASCADE;
  DROP TABLE "intakes_included" CASCADE;
  DROP TABLE "intakes_booking_policies" CASCADE;
  DROP TABLE "intakes" CASCADE;
  DROP TABLE "intakes_rels" CASCADE;
  DROP TABLE "students_access_log" CASCADE;
  DROP TABLE "students" CASCADE;
  DROP TABLE "students_rels" CASCADE;
  DROP TABLE "enrollments" CASCADE;
  DROP TABLE "course_resources" CASCADE;
  DROP TABLE "announcements" CASCADE;
  DROP TABLE "payments" CASCADE;
  DROP TABLE "certificates" CASCADE;
  DROP TABLE "enquiries" CASCADE;
  DROP TABLE "enquiries_texts" CASCADE;
  DROP TABLE "applications_trainees" CASCADE;
  DROP TABLE "applications" CASCADE;
  DROP TABLE "redirects" CASCADE;
  DROP TABLE "redirects_rels" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "staff_emails" CASCADE;
  DROP TABLE "site_settings_footer_columns_links" CASCADE;
  DROP TABLE "site_settings_footer_columns" CASCADE;
  DROP TABLE "site_settings_legal_links" CASCADE;
  DROP TABLE "site_settings_navigation" CASCADE;
  DROP TABLE "site_settings_social_links" CASCADE;
  DROP TABLE "site_settings" CASCADE;
  DROP TYPE "public"."enum_users_role";
  DROP TYPE "public"."enum_content_pages_copy_overrides_target";
  DROP TYPE "public"."enum_content_pages_blocks_hero_variant";
  DROP TYPE "public"."enum_content_pages_blocks_split_image_side";
  DROP TYPE "public"."enum_content_pages_blocks_form_embed_form_type";
  DROP TYPE "public"."enum_content_pages_blocks_image_text_image_side";
  DROP TYPE "public"."enum_content_pages_render_mode";
  DROP TYPE "public"."enum_content_pages_status";
  DROP TYPE "public"."enum__content_pages_v_version_copy_overrides_target";
  DROP TYPE "public"."enum__content_pages_v_blocks_hero_variant";
  DROP TYPE "public"."enum__content_pages_v_blocks_split_image_side";
  DROP TYPE "public"."enum__content_pages_v_blocks_form_embed_form_type";
  DROP TYPE "public"."enum__content_pages_v_blocks_image_text_image_side";
  DROP TYPE "public"."enum__content_pages_v_version_render_mode";
  DROP TYPE "public"."enum__content_pages_v_version_status";
  DROP TYPE "public"."enum_courses_delivery_modes";
  DROP TYPE "public"."enum_courses_category";
  DROP TYPE "public"."enum_intakes_currency";
  DROP TYPE "public"."enum_intakes_status";
  DROP TYPE "public"."enum_students_status";
  DROP TYPE "public"."enum_students_access_portal_access";
  DROP TYPE "public"."enum_enrollments_source";
  DROP TYPE "public"."enum_enrollments_status";
  DROP TYPE "public"."enum_course_resources_resource_type";
  DROP TYPE "public"."enum_announcements_audience";
  DROP TYPE "public"."enum_payments_method";
  DROP TYPE "public"."enum_payments_status";
  DROP TYPE "public"."enum_certificates_status";
  DROP TYPE "public"."enum_enquiries_type";
  DROP TYPE "public"."enum_enquiries_status";
  DROP TYPE "public"."enum_applications_payment_method";
  DROP TYPE "public"."enum_applications_payment_status";
  DROP TYPE "public"."enum_applications_status";
  DROP TYPE "public"."enum_redirects_to_type";
  DROP TYPE "public"."enum_site_settings_payment_instructions_mpesa_type";`)
}
