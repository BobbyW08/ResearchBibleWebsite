import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";
import { sql } from "@payloadcms/db-postgres";

// Migration: add the guide_feedback collection (2-question Deep Dive
// feedback widget — match score + likelihood-to-recommend, both 1-5, plus
// an optional comment). Joined by guide slug, not a user: the Long Guide
// gate is cookie-only (see lib/deep-dive-gate.ts), so there's no
// VisitorProfiles row to attach this to.

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS payload_cms.guide_feedback (
      id          serial PRIMARY KEY,
      slug        varchar NOT NULL,
      match_score numeric NOT NULL,
      nps_score   numeric NOT NULL,
      comment     varchar,
      updated_at  timestamptz NOT NULL,
      created_at  timestamptz NOT NULL
    );

    CREATE INDEX IF NOT EXISTS guide_feedback_slug_idx
      ON payload_cms.guide_feedback (slug);

    ALTER TABLE payload_cms.payload_locked_documents_rels
      ADD COLUMN IF NOT EXISTS guide_feedback_id integer;

    DO $$ BEGIN
      ALTER TABLE payload_cms.payload_locked_documents_rels ADD CONSTRAINT payload_locked_documents_rels_guide_feedback_fk
        FOREIGN KEY (guide_feedback_id) REFERENCES payload_cms.guide_feedback(id) ON DELETE CASCADE;
    EXCEPTION WHEN duplicate_object THEN null; END $$;

    CREATE INDEX IF NOT EXISTS payload_locked_documents_rels_guide_feedback_id_idx
      ON payload_cms.payload_locked_documents_rels (guide_feedback_id);
  `);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE payload_cms.payload_locked_documents_rels
      DROP COLUMN IF EXISTS guide_feedback_id;

    DROP TABLE IF EXISTS payload_cms.guide_feedback;
  `);
}
