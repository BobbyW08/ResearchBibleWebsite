import type { CollectionConfig } from "payload";

const isAdmin = ({ req: { user } }: { req: { user: unknown } }) => !!user;

export const ResearchBibles: CollectionConfig = {
  slug: "research-bibles",
  access: {
    read: () => true,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "version", "lastUpdated", "syncState.conflictDetectedAt", "_status"],
    description: "Draft = awaiting Bobby review. Published = live at /research/[slug].",
  },
  versions: { drafts: true },
  fields: [
    {
      name: "slug",
      type: "text",
      required: true,
      unique: true,
      admin: {
        description: "Set by sync webhook on first ingest. Never edit manually after that.",
      },
    },
    { name: "title", type: "text", required: true },
    {
      name: "version",
      type: "text",
      required: true,
      defaultValue: "1.0",
      admin: {
        description: "Managed by sync webhook. Do not edit manually.",
        readOnly: true,
      },
    },
    {
      name: "lastUpdated",
      type: "date",
      admin: { date: { pickerAppearance: "dayOnly" } },
    },
    {
      name: "tags",
      type: "array",
      admin: {
        description: "Site-owned. Bobby assigns manually. Sync webhook never touches this.",
      },
      fields: [{ name: "tag", type: "text", required: true }],
    },
    { name: "noindex", type: "checkbox", defaultValue: false },
    {
      name: "changelog",
      type: "array",
      admin: {
        description: "Prepended by sync webhook. Do not manually reorder existing entries.",
      },
      fields: [
        { name: "date", type: "date", required: true },
        { name: "summary", type: "text", required: true },
        {
          name: "prUrl",
          type: "text",
          admin: {
            description:
              "No longer populated. Kept for records migrated from the old GitHub PR flow.",
          },
        },
      ],
    },
    { name: "body", type: "richText", required: true },
    {
      type: "collapsible",
      label: "Sync State",
      admin: { initCollapsed: true },
      fields: [
        {
          name: "syncState",
          type: "group",
          admin: {
            description:
              "Managed by the Drive sync webhook. Only acceptDriveVersion is editable here.",
          },
          fields: [
            {
              name: "lastSyncedSourceHash",
              type: "text",
              admin: { readOnly: true, description: "sha256 of the Drive markdown the last sync wrote." },
            },
            {
              name: "lastSyncedBodyFingerprint",
              type: "text",
              admin: { readOnly: true, description: "Normalized sha256 of the Lexical body written by the last sync." },
            },
            {
              name: "lastSyncedAt",
              type: "date",
              admin: { readOnly: true },
            },
            {
              name: "conflictDetectedAt",
              type: "date",
              admin: { readOnly: true, description: "Set when a sync detects that the body was edited in admin after the last sync." },
            },
            {
              name: "conflictSourceHash",
              type: "text",
              admin: { readOnly: true, description: "Drive source hash of the sync that detected the conflict." },
            },
            {
              name: "acceptDriveVersion",
              type: "checkbox",
              defaultValue: false,
              admin: {
                description:
                  "Tick this and save to let the next sync overwrite the current body with the Drive version. The conflict fields are cleared automatically.",
              },
            },
          ],
        },
      ],
    },
  ],
};
