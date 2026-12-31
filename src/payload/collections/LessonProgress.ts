import type { CollectionConfig } from "payload";
import { isAdmin } from "../access/roles";

export const LessonProgress: CollectionConfig = {
  slug: "lesson-progress",
  dbName: "lesson_progress",
  admin: {
    useAsTitle: "lessonId",
    defaultColumns: ["userId", "lessonId", "completedAt"],
    description: "Records when a visitor completes a lesson.",
  },
  access: {
    read: isAdmin,
    create: () => false,
    update: isAdmin,
    delete: isAdmin,
  },
  fields: [
    {
      name: "userId",
      type: "text",
      required: true,
      index: true,
      admin: { description: "Neon Auth user ID." },
    },
    {
      name: "lessonId",
      type: "text",
      required: true,
      index: true,
      admin: { description: "Payload Lessons document ID." },
    },
    {
      name: "completedAt",
      type: "date",
      required: true,
      admin: { description: "UTC timestamp set server-side on completion." },
    },
  ],
};
