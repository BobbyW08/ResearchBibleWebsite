import type { CollectionConfig } from "payload";

export const GuideFeedback: CollectionConfig = {
  slug: "guide-feedback",
  dbName: "guide_feedback",
  admin: {
    useAsTitle: "slug",
    defaultColumns: ["slug", "matchScore", "npsScore", "createdAt"],
    description:
      "2-question feedback from the Deep Dive / Long Guide widget. No visitor account is attached (the gate is cookie-only, not accounts) — joined by guide slug, not a user.",
  },
  access: {
    read: ({ req: { user } }) => !!user,
    create: () => true,
    update: () => false,
    delete: ({ req: { user } }) => !!user,
  },
  fields: [
    {
      name: "slug",
      type: "text",
      required: true,
      admin: { description: "The Deep Dive's slug this feedback is about." },
    },
    {
      name: "matchScore",
      type: "number",
      required: true,
      min: 1,
      max: 5,
      admin: { description: "\"Did this guide match what you needed?\" 1-5." },
    },
    {
      name: "npsScore",
      type: "number",
      required: true,
      min: 1,
      max: 5,
      admin: { description: "\"How likely are you to recommend this?\" 1-5." },
    },
    {
      name: "comment",
      type: "textarea",
      required: false,
    },
  ],
};
