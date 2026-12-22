import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";
import { sql } from "@payloadcms/db-postgres";

// Adds VisitorProfiles.readSlugs (a Payload array field, one row per Deep
// Dive slug the visitor has opened while signed in). Same shape as every
// other array sub-table in this schema (see payload_cms.faq_items):
// varchar id PK, integer _order, integer _parent_id FK back to the owner row.

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS payload_cms.visitor_profiles_read_slugs (
      _order     integer NOT NULL,
      _parent_id integer NOT NULL,
      id         varchar PRIMARY KEY,
      slug       varchar NOT NULL
    );

    DO $$ BEGIN
      ALTER TABLE payload_cms.visitor_profiles_read_slugs
        ADD CONSTRAINT visitor_profiles_read_slugs_parent_id_fk
        FOREIGN KEY (_parent_id) REFERENCES payload_cms.visitor_profiles(id)
        ON DELETE CASCADE;
    EXCEPTION WHEN duplicate_object THEN null; END $$;

    CREATE INDEX IF NOT EXISTS visitor_profiles_read_slugs_order_idx
      ON payload_cms.visitor_profiles_read_slugs USING btree (_order);

    CREATE INDEX IF NOT EXISTS visitor_profiles_read_slugs_parent_id_idx
      ON payload_cms.visitor_profiles_read_slugs USING btree (_parent_id);
  `);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE IF EXISTS payload_cms.visitor_profiles_read_slugs;
  `);
}
