import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_comics_direction" AS ENUM('ltr', 'rtl', 'strip');
  CREATE TYPE "public"."enum_comics_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__comics_v_version_direction" AS ENUM('ltr', 'rtl', 'strip');
  CREATE TYPE "public"."enum__comics_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__comics_v_published_locale" AS ENUM('en', 'zh-CN', 'zh-TW', 'ja', 'ko', 'es', 'fr', 'de', 'pt', 'ru');
  CREATE TYPE "public"."enum_episodes_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__episodes_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__episodes_v_published_locale" AS ENUM('en', 'zh-CN', 'zh-TW', 'ja', 'ko', 'es', 'fr', 'de', 'pt', 'ru');
  CREATE TYPE "public"."enum_artworks_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__artworks_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__artworks_v_published_locale" AS ENUM('en', 'zh-CN', 'zh-TW', 'ja', 'ko', 'es', 'fr', 'de', 'pt', 'ru');
  CREATE TABLE "drawings" (
    "id" serial PRIMARY KEY NOT NULL,
    "digest" varchar,
    "prefix" varchar DEFAULT 'drawings',
    "_objectkey" varchar,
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
    "sizes_thumb_filename" varchar
  );

  CREATE TABLE "comics" (
    "id" serial PRIMARY KEY NOT NULL,
    "title" varchar,
    "slug" varchar,
    "description" varchar,
    "published_at" timestamp(3) with time zone,
    "cover_id" integer,
    "novel_id" integer,
    "direction" "enum_comics_direction" DEFAULT 'ltr',
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "_status" "enum_comics_status" DEFAULT 'draft'
  );

  CREATE TABLE "_comics_v" (
    "id" serial PRIMARY KEY NOT NULL,
    "parent_id" integer,
    "version_title" varchar,
    "version_slug" varchar,
    "version_description" varchar,
    "version_published_at" timestamp(3) with time zone,
    "version_cover_id" integer,
    "version_novel_id" integer,
    "version_direction" "enum__comics_v_version_direction" DEFAULT 'ltr',
    "version_updated_at" timestamp(3) with time zone,
    "version_created_at" timestamp(3) with time zone,
    "version__status" "enum__comics_v_version_status" DEFAULT 'draft',
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "snapshot" boolean,
    "published_locale" "enum__comics_v_published_locale",
    "latest" boolean
  );

  CREATE TABLE "episodes_pages" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "slug" varchar,
    "image_id" integer,
    "alt" varchar,
    "spread" boolean
  );

  CREATE TABLE "episodes" (
    "id" serial PRIMARY KEY NOT NULL,
    "comic_id" integer,
    "title" varchar,
    "slug" varchar,
    "position" numeric DEFAULT 0,
    "published_at" timestamp(3) with time zone,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "_status" "enum_episodes_status" DEFAULT 'draft'
  );

  CREATE TABLE "_episodes_v_version_pages" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "slug" varchar,
    "image_id" integer,
    "alt" varchar,
    "spread" boolean,
    "_uuid" varchar
  );

  CREATE TABLE "_episodes_v" (
    "id" serial PRIMARY KEY NOT NULL,
    "parent_id" integer,
    "version_comic_id" integer,
    "version_title" varchar,
    "version_slug" varchar,
    "version_position" numeric DEFAULT 0,
    "version_published_at" timestamp(3) with time zone,
    "version_updated_at" timestamp(3) with time zone,
    "version_created_at" timestamp(3) with time zone,
    "version__status" "enum__episodes_v_version_status" DEFAULT 'draft',
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "snapshot" boolean,
    "published_locale" "enum__episodes_v_published_locale",
    "latest" boolean
  );

  CREATE TABLE "artworks_pages" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "slug" varchar,
    "image_id" integer,
    "alt" varchar
  );

  CREATE TABLE "artworks" (
    "id" serial PRIMARY KEY NOT NULL,
    "title" varchar,
    "slug" varchar,
    "description" varchar,
    "published_at" timestamp(3) with time zone,
    "novel_id" integer,
    "comic_id" integer,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "_status" "enum_artworks_status" DEFAULT 'draft'
  );

  CREATE TABLE "_artworks_v_version_pages" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "slug" varchar,
    "image_id" integer,
    "alt" varchar,
    "_uuid" varchar
  );

  CREATE TABLE "_artworks_v" (
    "id" serial PRIMARY KEY NOT NULL,
    "parent_id" integer,
    "version_title" varchar,
    "version_slug" varchar,
    "version_description" varchar,
    "version_published_at" timestamp(3) with time zone,
    "version_novel_id" integer,
    "version_comic_id" integer,
    "version_updated_at" timestamp(3) with time zone,
    "version_created_at" timestamp(3) with time zone,
    "version__status" "enum__artworks_v_version_status" DEFAULT 'draft',
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "snapshot" boolean,
    "published_locale" "enum__artworks_v_published_locale",
    "latest" boolean
  );

  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "drawings_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "comics_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "episodes_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "artworks_id" integer;
  ALTER TABLE "comics" ADD CONSTRAINT "comics_cover_id_drawings_id_fk" FOREIGN KEY ("cover_id") REFERENCES "public"."drawings"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "comics" ADD CONSTRAINT "comics_novel_id_novels_id_fk" FOREIGN KEY ("novel_id") REFERENCES "public"."novels"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_comics_v" ADD CONSTRAINT "_comics_v_parent_id_comics_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."comics"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_comics_v" ADD CONSTRAINT "_comics_v_version_cover_id_drawings_id_fk" FOREIGN KEY ("version_cover_id") REFERENCES "public"."drawings"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_comics_v" ADD CONSTRAINT "_comics_v_version_novel_id_novels_id_fk" FOREIGN KEY ("version_novel_id") REFERENCES "public"."novels"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "episodes_pages" ADD CONSTRAINT "episodes_pages_image_id_drawings_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."drawings"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "episodes_pages" ADD CONSTRAINT "episodes_pages_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."episodes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "episodes" ADD CONSTRAINT "episodes_comic_id_comics_id_fk" FOREIGN KEY ("comic_id") REFERENCES "public"."comics"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_episodes_v_version_pages" ADD CONSTRAINT "_episodes_v_version_pages_image_id_drawings_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."drawings"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_episodes_v_version_pages" ADD CONSTRAINT "_episodes_v_version_pages_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_episodes_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_episodes_v" ADD CONSTRAINT "_episodes_v_parent_id_episodes_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."episodes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_episodes_v" ADD CONSTRAINT "_episodes_v_version_comic_id_comics_id_fk" FOREIGN KEY ("version_comic_id") REFERENCES "public"."comics"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "artworks_pages" ADD CONSTRAINT "artworks_pages_image_id_drawings_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."drawings"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "artworks_pages" ADD CONSTRAINT "artworks_pages_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."artworks"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "artworks" ADD CONSTRAINT "artworks_novel_id_novels_id_fk" FOREIGN KEY ("novel_id") REFERENCES "public"."novels"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "artworks" ADD CONSTRAINT "artworks_comic_id_comics_id_fk" FOREIGN KEY ("comic_id") REFERENCES "public"."comics"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_artworks_v_version_pages" ADD CONSTRAINT "_artworks_v_version_pages_image_id_drawings_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."drawings"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_artworks_v_version_pages" ADD CONSTRAINT "_artworks_v_version_pages_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_artworks_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_artworks_v" ADD CONSTRAINT "_artworks_v_parent_id_artworks_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."artworks"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_artworks_v" ADD CONSTRAINT "_artworks_v_version_novel_id_novels_id_fk" FOREIGN KEY ("version_novel_id") REFERENCES "public"."novels"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_artworks_v" ADD CONSTRAINT "_artworks_v_version_comic_id_comics_id_fk" FOREIGN KEY ("version_comic_id") REFERENCES "public"."comics"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "drawings_digest_idx" ON "drawings" USING btree ("digest");
  CREATE INDEX "drawings_updated_at_idx" ON "drawings" USING btree ("updated_at");
  CREATE INDEX "drawings_created_at_idx" ON "drawings" USING btree ("created_at");
  CREATE UNIQUE INDEX "drawings_filename_idx" ON "drawings" USING btree ("filename");
  CREATE INDEX "drawings_sizes_thumb_sizes_thumb_filename_idx" ON "drawings" USING btree ("sizes_thumb_filename");
  CREATE UNIQUE INDEX "comics_slug_idx" ON "comics" USING btree ("slug");
  CREATE INDEX "comics_cover_idx" ON "comics" USING btree ("cover_id");
  CREATE INDEX "comics_novel_idx" ON "comics" USING btree ("novel_id");
  CREATE INDEX "comics_updated_at_idx" ON "comics" USING btree ("updated_at");
  CREATE INDEX "comics_created_at_idx" ON "comics" USING btree ("created_at");
  CREATE INDEX "comics__status_idx" ON "comics" USING btree ("_status");
  CREATE INDEX "_comics_v_parent_idx" ON "_comics_v" USING btree ("parent_id");
  CREATE INDEX "_comics_v_version_version_slug_idx" ON "_comics_v" USING btree ("version_slug");
  CREATE INDEX "_comics_v_version_version_cover_idx" ON "_comics_v" USING btree ("version_cover_id");
  CREATE INDEX "_comics_v_version_version_novel_idx" ON "_comics_v" USING btree ("version_novel_id");
  CREATE INDEX "_comics_v_version_version_updated_at_idx" ON "_comics_v" USING btree ("version_updated_at");
  CREATE INDEX "_comics_v_version_version_created_at_idx" ON "_comics_v" USING btree ("version_created_at");
  CREATE INDEX "_comics_v_version_version__status_idx" ON "_comics_v" USING btree ("version__status");
  CREATE INDEX "_comics_v_created_at_idx" ON "_comics_v" USING btree ("created_at");
  CREATE INDEX "_comics_v_updated_at_idx" ON "_comics_v" USING btree ("updated_at");
  CREATE INDEX "_comics_v_snapshot_idx" ON "_comics_v" USING btree ("snapshot");
  CREATE INDEX "_comics_v_published_locale_idx" ON "_comics_v" USING btree ("published_locale");
  CREATE INDEX "_comics_v_latest_idx" ON "_comics_v" USING btree ("latest");
  CREATE INDEX "episodes_pages_order_idx" ON "episodes_pages" USING btree ("_order");
  CREATE INDEX "episodes_pages_parent_id_idx" ON "episodes_pages" USING btree ("_parent_id");
  CREATE INDEX "episodes_pages_image_idx" ON "episodes_pages" USING btree ("image_id");
  CREATE INDEX "episodes_comic_idx" ON "episodes" USING btree ("comic_id");
  CREATE INDEX "episodes_updated_at_idx" ON "episodes" USING btree ("updated_at");
  CREATE INDEX "episodes_created_at_idx" ON "episodes" USING btree ("created_at");
  CREATE INDEX "episodes__status_idx" ON "episodes" USING btree ("_status");
  CREATE UNIQUE INDEX "comic_slug_idx" ON "episodes" USING btree ("comic_id","slug");
  CREATE INDEX "_episodes_v_version_pages_order_idx" ON "_episodes_v_version_pages" USING btree ("_order");
  CREATE INDEX "_episodes_v_version_pages_parent_id_idx" ON "_episodes_v_version_pages" USING btree ("_parent_id");
  CREATE INDEX "_episodes_v_version_pages_image_idx" ON "_episodes_v_version_pages" USING btree ("image_id");
  CREATE INDEX "_episodes_v_parent_idx" ON "_episodes_v" USING btree ("parent_id");
  CREATE INDEX "_episodes_v_version_version_comic_idx" ON "_episodes_v" USING btree ("version_comic_id");
  CREATE INDEX "_episodes_v_version_version_updated_at_idx" ON "_episodes_v" USING btree ("version_updated_at");
  CREATE INDEX "_episodes_v_version_version_created_at_idx" ON "_episodes_v" USING btree ("version_created_at");
  CREATE INDEX "_episodes_v_version_version__status_idx" ON "_episodes_v" USING btree ("version__status");
  CREATE INDEX "_episodes_v_created_at_idx" ON "_episodes_v" USING btree ("created_at");
  CREATE INDEX "_episodes_v_updated_at_idx" ON "_episodes_v" USING btree ("updated_at");
  CREATE INDEX "_episodes_v_snapshot_idx" ON "_episodes_v" USING btree ("snapshot");
  CREATE INDEX "_episodes_v_published_locale_idx" ON "_episodes_v" USING btree ("published_locale");
  CREATE INDEX "_episodes_v_latest_idx" ON "_episodes_v" USING btree ("latest");
  CREATE INDEX "version_comic_version_slug_idx" ON "_episodes_v" USING btree ("version_comic_id","version_slug");
  CREATE INDEX "artworks_pages_order_idx" ON "artworks_pages" USING btree ("_order");
  CREATE INDEX "artworks_pages_parent_id_idx" ON "artworks_pages" USING btree ("_parent_id");
  CREATE INDEX "artworks_pages_image_idx" ON "artworks_pages" USING btree ("image_id");
  CREATE UNIQUE INDEX "artworks_slug_idx" ON "artworks" USING btree ("slug");
  CREATE INDEX "artworks_novel_idx" ON "artworks" USING btree ("novel_id");
  CREATE INDEX "artworks_comic_idx" ON "artworks" USING btree ("comic_id");
  CREATE INDEX "artworks_updated_at_idx" ON "artworks" USING btree ("updated_at");
  CREATE INDEX "artworks_created_at_idx" ON "artworks" USING btree ("created_at");
  CREATE INDEX "artworks__status_idx" ON "artworks" USING btree ("_status");
  CREATE INDEX "_artworks_v_version_pages_order_idx" ON "_artworks_v_version_pages" USING btree ("_order");
  CREATE INDEX "_artworks_v_version_pages_parent_id_idx" ON "_artworks_v_version_pages" USING btree ("_parent_id");
  CREATE INDEX "_artworks_v_version_pages_image_idx" ON "_artworks_v_version_pages" USING btree ("image_id");
  CREATE INDEX "_artworks_v_parent_idx" ON "_artworks_v" USING btree ("parent_id");
  CREATE INDEX "_artworks_v_version_version_slug_idx" ON "_artworks_v" USING btree ("version_slug");
  CREATE INDEX "_artworks_v_version_version_novel_idx" ON "_artworks_v" USING btree ("version_novel_id");
  CREATE INDEX "_artworks_v_version_version_comic_idx" ON "_artworks_v" USING btree ("version_comic_id");
  CREATE INDEX "_artworks_v_version_version_updated_at_idx" ON "_artworks_v" USING btree ("version_updated_at");
  CREATE INDEX "_artworks_v_version_version_created_at_idx" ON "_artworks_v" USING btree ("version_created_at");
  CREATE INDEX "_artworks_v_version_version__status_idx" ON "_artworks_v" USING btree ("version__status");
  CREATE INDEX "_artworks_v_created_at_idx" ON "_artworks_v" USING btree ("created_at");
  CREATE INDEX "_artworks_v_updated_at_idx" ON "_artworks_v" USING btree ("updated_at");
  CREATE INDEX "_artworks_v_snapshot_idx" ON "_artworks_v" USING btree ("snapshot");
  CREATE INDEX "_artworks_v_published_locale_idx" ON "_artworks_v" USING btree ("published_locale");
  CREATE INDEX "_artworks_v_latest_idx" ON "_artworks_v" USING btree ("latest");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_drawings_fk" FOREIGN KEY ("drawings_id") REFERENCES "public"."drawings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_comics_fk" FOREIGN KEY ("comics_id") REFERENCES "public"."comics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_episodes_fk" FOREIGN KEY ("episodes_id") REFERENCES "public"."episodes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_artworks_fk" FOREIGN KEY ("artworks_id") REFERENCES "public"."artworks"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_locales_parent_id_idx" ON "pages_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_locales_parent_id_idx" ON "_pages_v_locales" USING btree ("_parent_id");
  CREATE INDEX "entries_locales_parent_id_idx" ON "entries_locales" USING btree ("_parent_id");
  CREATE INDEX "_entries_v_locales_parent_id_idx" ON "_entries_v_locales" USING btree ("_parent_id");
  CREATE INDEX "media_locales_parent_id_idx" ON "media_locales" USING btree ("_parent_id");
  CREATE INDEX "payload_locked_documents_rels_drawings_id_idx" ON "payload_locked_documents_rels" USING btree ("drawings_id");
  CREATE INDEX "payload_locked_documents_rels_comics_id_idx" ON "payload_locked_documents_rels" USING btree ("comics_id");
  CREATE INDEX "payload_locked_documents_rels_episodes_id_idx" ON "payload_locked_documents_rels" USING btree ("episodes_id");
  CREATE INDEX "payload_locked_documents_rels_artworks_id_idx" ON "payload_locked_documents_rels" USING btree ("artworks_id");
  CREATE INDEX "site_settings_navigation_locales_parent_id_idx" ON "site_settings_navigation_locales" USING btree ("_parent_id");
  CREATE INDEX "site_settings_socials_locales_parent_id_idx" ON "site_settings_socials_locales" USING btree ("_parent_id");
  CREATE INDEX "site_settings_locales_parent_id_idx" ON "site_settings_locales" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "drawings" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "comics" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_comics_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "episodes_pages" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "episodes" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_episodes_v_version_pages" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_episodes_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "artworks_pages" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "artworks" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_artworks_v_version_pages" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_artworks_v" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "drawings" CASCADE;
  DROP TABLE "comics" CASCADE;
  DROP TABLE "_comics_v" CASCADE;
  DROP TABLE "episodes_pages" CASCADE;
  DROP TABLE "episodes" CASCADE;
  DROP TABLE "_episodes_v_version_pages" CASCADE;
  DROP TABLE "_episodes_v" CASCADE;
  DROP TABLE "artworks_pages" CASCADE;
  DROP TABLE "artworks" CASCADE;
  DROP TABLE "_artworks_v_version_pages" CASCADE;
  DROP TABLE "_artworks_v" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_drawings_fk";

  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_comics_fk";

  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_episodes_fk";

  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_artworks_fk";

  DROP INDEX "pages_locales_parent_id_idx";
  DROP INDEX "_pages_v_locales_parent_id_idx";
  DROP INDEX "entries_locales_parent_id_idx";
  DROP INDEX "_entries_v_locales_parent_id_idx";
  DROP INDEX "media_locales_parent_id_idx";
  DROP INDEX "payload_locked_documents_rels_drawings_id_idx";
  DROP INDEX "payload_locked_documents_rels_comics_id_idx";
  DROP INDEX "payload_locked_documents_rels_episodes_id_idx";
  DROP INDEX "payload_locked_documents_rels_artworks_id_idx";
  DROP INDEX "site_settings_navigation_locales_parent_id_idx";
  DROP INDEX "site_settings_socials_locales_parent_id_idx";
  DROP INDEX "site_settings_locales_parent_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "drawings_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "comics_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "episodes_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "artworks_id";
  DROP TYPE "public"."enum_comics_direction";
  DROP TYPE "public"."enum_comics_status";
  DROP TYPE "public"."enum__comics_v_version_direction";
  DROP TYPE "public"."enum__comics_v_version_status";
  DROP TYPE "public"."enum__comics_v_published_locale";
  DROP TYPE "public"."enum_episodes_status";
  DROP TYPE "public"."enum__episodes_v_version_status";
  DROP TYPE "public"."enum__episodes_v_published_locale";
  DROP TYPE "public"."enum_artworks_status";
  DROP TYPE "public"."enum__artworks_v_version_status";
  DROP TYPE "public"."enum__artworks_v_published_locale";`)
}
