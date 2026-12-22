import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";
import { sql } from "@payloadcms/db-postgres";

// Adds the FAQ global items' `category` select field, so the standalone
// /faq page can group questions (What this is / Cost & scheduling /
// Safety & boundaries / Organizations) instead of one flat list.

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE payload_cms.enum_faq_items_category AS ENUM (
        'what-this-is', 'cost-scheduling', 'safety-boundaries', 'organizations'
      );
    EXCEPTION WHEN duplicate_object THEN null; END $$;

    ALTER TABLE payload_cms.faq_items
      ADD COLUMN IF NOT EXISTS category payload_cms.enum_faq_items_category;
  `);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE payload_cms.faq_items
      DROP COLUMN IF EXISTS category;

    DROP TYPE IF EXISTS payload_cms.enum_faq_items_category;
  `);
}
