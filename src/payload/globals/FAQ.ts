import type { GlobalConfig } from "payload";

const isAdmin = ({ req: { user } }: { req: { user: unknown } }) => !!user;

export const FAQ: GlobalConfig = {
  slug: "faq",
  access: { read: () => true, update: isAdmin },
  admin: { description: "FAQ section on the homepage. Drag rows to reorder." },
  fields: [
    {
      name: "items",
      type: "array",
      fields: [
        { name: "question", type: "text", required: true },
        { name: "answer", type: "textarea", required: true },
        {
          name: "category",
          type: "select",
          options: [
            { label: "What this is", value: "what-this-is" },
            { label: "Cost & scheduling", value: "cost-scheduling" },
            { label: "Safety & boundaries", value: "safety-boundaries" },
            { label: "Organizations", value: "organizations" },
          ],
          admin: {
            description:
              "Groups this question on the standalone /faq page. Leave blank and it falls under \"Other\".",
          },
        },
      ],
    },
  ],
};
