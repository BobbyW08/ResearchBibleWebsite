import type { CollectionConfig } from "payload";
import { isAdmin, isLoggedIn } from "../access/roles";

export const Comments: CollectionConfig = {
  slug: "comments",
  dbName: "community_comments",
  access: {
    // Moderators read/update (hide, remove) comments; only admins hard-delete.
    read: isLoggedIn,
    create: () => false,
    update: isLoggedIn,
    delete: isAdmin,
  },
  admin: {
    useAsTitle: "content",
    defaultColumns: ["content", "author", "post", "status", "createdAt"],
    description: "Replies to community posts.",
  },
  fields: [
    {
      name: "post",
      type: "relationship",
      relationTo: "posts",
      required: true,
    },
    {
      name: "author",
      type: "relationship",
      relationTo: "visitor-profiles",
      required: true,
    },
    {
      name: "content",
      type: "textarea",
      required: true,
      admin: { description: "Max 1000 characters." },
    },
    {
      name: "status",
      type: "select",
      required: true,
      defaultValue: "visible",
      options: [
        { label: "Visible", value: "visible" },
        { label: "Hidden (moderator action)", value: "hidden" },
        { label: "Removed", value: "removed" },
      ],
      admin: {
        description: "Hidden and removed comments do not appear in the thread.",
      },
    },
  ],
};
