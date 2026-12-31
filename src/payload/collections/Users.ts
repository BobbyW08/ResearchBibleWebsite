import type { CollectionConfig } from "payload";
import { isAdmin } from "../access/roles";

// Self-or-admin: a user may read/update their own account; admins can
// read/update any. Returning a Where clause (instead of true/false) scopes
// a non-admin to only their own document.
const selfOrAdmin = ({ req: { user } }: { req: { user: unknown } }) => {
  if (isAdmin({ req: { user } })) return true;
  if (!user) return false;
  return { id: { equals: (user as Record<string, unknown>).id } };
};

export const Users: CollectionConfig = {
  slug: "users",
  admin: {
    useAsTitle: "email",
    defaultColumns: ["email", "name", "role"],
    description: "Admin panel users only. Separate from site visitor accounts (Neon Auth).",
  },
  auth: true,
  access: {
    read: selfOrAdmin,
    create: isAdmin,
    update: selfOrAdmin,
    delete: isAdmin,
  },
  fields: [
    { name: "name", type: "text" },
    {
      name: "role",
      type: "select",
      defaultValue: "moderator",
      required: true,
      options: [
        { label: "Admin", value: "admin" },
        { label: "Moderator", value: "moderator" },
      ],
      access: { update: isAdmin },
      admin: {
        description:
          "Admins have full access. Moderators can read/update posts, comments, reports and set profile status only. Only an admin can change this field.",
      },
    },
  ],
};
