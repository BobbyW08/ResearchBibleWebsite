import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";
import { sql } from "@payloadcms/db-postgres";

// Adds VisitorProfiles.readShortSlugs (Quick Guide slugs opened, mirrors
// readSlugs for Long Guides) and VisitorProfiles.savedSlugs (Long Guide
// slugs starred in the Member Library). Same shape as
// visitor_profiles_read_slugs: varchar id PK, integer _order, integer
// _parent_id FK back to the owner row.

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS payload_cms.visitor_profiles_read_short_slugs (
      _order     integer NOT NULL,
      _parent_id integer NOT NULL,
      id         varchar PRIMARY KEY,
      slug       varchar NOT NULL
    );

    DO $$ BEGIN
      ALTER TABLE payload_cms.visitor_profiles_read_short_slugs
        ADD CONSTRAINT visitor_profiles_read_short_slugs_parent_id_fk
        FOREIGN KEY (_parent_id) REFERENCES payload_cms.visitor_profiles(id)
        ON DELETE CASCADE;
    EXCEPTION WHEN duplicate_object THEN null; END $$;

    CREATE INDEX IF NOT EXISTS visitor_profiles_read_short_slugs_order_idx
      ON payload_cms.visitor_profiles_read_short_slugs USING btree (_order);

    CREATE INDEX IF NOT EXISTS visitor_profiles_read_short_slugs_parent_id_idx
      ON payload_cms.visitor_profiles_read_short_slugs USING btree (_parent_id);

    CREATE TABLE IF NOT EXISTS payload_cms.visitor_profiles_saved_slugs (
      _order     integer NOT NULL,
      _parent_id integer NOT NULL,
      id         varchar PRIMARY KEY,
      slug       varchar NOT NULL
    );

    DO $$ BEGIN
      ALTER TABLE payload_cms.visitor_profiles_saved_slugs
        ADD CONSTRAINT visitor_profiles_saved_slugs_parent_id_fk
        FOREIGN KEY (_parent_id) REFERENCES payload_cms.visitor_profiles(id)
        ON DELETE CASCADE;
    EXCEPTION WHEN duplicate_object THEN null; END $$;

    CREATE INDEX IF NOT EXISTS visitor_profiles_saved_slugs_order_idx
      ON payload_cms.visitor_profiles_saved_slugs USING btree (_order);

    CREATE INDEX IF NOT EXISTS visitor_profiles_saved_slugs_parent_id_idx
      ON payload_cms.visitor_profiles_saved_slugs USING btree (_parent_id);
  `);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE IF EXISTS payload_cms.visitor_profiles_read_short_slugs;
    DROP TABLE IF EXISTS payload_cms.visitor_profiles_saved_slugs;
  `);
}
