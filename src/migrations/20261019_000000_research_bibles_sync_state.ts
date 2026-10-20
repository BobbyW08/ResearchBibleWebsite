import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "payload_cms"."research_bibles"
      ADD COLUMN IF NOT EXISTS "sync_state_last_synced_source_hash" varchar,
      ADD COLUMN IF NOT EXISTS "sync_state_last_synced_body_fingerprint" varchar,
      ADD COLUMN IF NOT EXISTS "sync_state_last_synced_at" timestamp(3) with time zone,
      ADD COLUMN IF NOT EXISTS "sync_state_conflict_detected_at" timestamp(3) with time zone,
      ADD COLUMN IF NOT EXISTS "sync_state_conflict_source_hash" varchar,
      ADD COLUMN IF NOT EXISTS "sync_state_accept_drive_version" boolean DEFAULT false;

    ALTER TABLE "payload_cms"."_research_bibles_v"
      ADD COLUMN IF NOT EXISTS "version_sync_state_last_synced_source_hash" varchar,
      ADD COLUMN IF NOT EXISTS "version_sync_state_last_synced_body_fingerprint" varchar,
      ADD COLUMN IF NOT EXISTS "version_sync_state_last_synced_at" timestamp(3) with time zone,
      ADD COLUMN IF NOT EXISTS "version_sync_state_conflict_detected_at" timestamp(3) with time zone,
      ADD COLUMN IF NOT EXISTS "version_sync_state_conflict_source_hash" varchar,
      ADD COLUMN IF NOT EXISTS "version_sync_state_accept_drive_version" boolean DEFAULT false;
  `);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "payload_cms"."research_bibles"
      DROP COLUMN IF EXISTS "sync_state_last_synced_source_hash",
      DROP COLUMN IF EXISTS "sync_state_last_synced_body_fingerprint",
      DROP COLUMN IF EXISTS "sync_state_last_synced_at",
      DROP COLUMN IF EXISTS "sync_state_conflict_detected_at",
      DROP COLUMN IF EXISTS "sync_state_conflict_source_hash",
      DROP COLUMN IF EXISTS "sync_state_accept_drive_version";

    ALTER TABLE "payload_cms"."_research_bibles_v"
      DROP COLUMN IF EXISTS "version_sync_state_last_synced_source_hash",
      DROP COLUMN IF EXISTS "version_sync_state_last_synced_body_fingerprint",
      DROP COLUMN IF EXISTS "version_sync_state_last_synced_at",
      DROP COLUMN IF EXISTS "version_sync_state_conflict_detected_at",
      DROP COLUMN IF EXISTS "version_sync_state_conflict_source_hash",
      DROP COLUMN IF EXISTS "version_sync_state_accept_drive_version";
  `);
}
