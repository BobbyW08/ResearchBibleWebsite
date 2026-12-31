import type { CollectionConfig } from "payload";
import { isAdmin } from "../access/roles";

export const Media: CollectionConfig = {
  slug: "media",
  admin: { useAsTitle: "filename" },
  // Public read: media URLs are embedded directly in rendered pages.
  access: {
    read: () => true,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  upload: true,
  fields: [{ name: "alt", type: "text", required: true }],
};
