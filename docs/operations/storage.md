# Storage

## Current state

**Resolved.** Payload uploads go through `@payloadcms/storage-vercel-blob`, wired into the `Media` collection in `payload.config.ts`. A Vercel Blob store is provisioned and connected to this Vercel project, with `BLOB_READ_WRITE_TOKEN` already set in Production, Preview, and Development env vars. Uploads through `/admin` now land in that Blob store and survive redeploys - the prior ephemeral-filesystem limitation (writes to `media/` on the local disk, wiped on every Vercel deploy) no longer applies.

Bobby can upload media through `/admin` normally.

## Start Here Row 2 photos

The three panel images in the Start Here section (`components/marketing/start-here.tsx`, `ROW_TWO_PANELS`) are currently Unsplash stock photo URLs. These are real URLs committed to the repo - they work but are placeholder content.

**BLOCKED-ON-BOBBY:** Swap `ROW_TWO_PANELS` URL constants when real photos are available. Real photos can now be uploaded through `/admin` (see above) or committed to `public/` - either is durable.
