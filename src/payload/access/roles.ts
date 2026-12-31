// Shared Payload admin-panel access checks. `isLoggedIn` accepts any
// authenticated Payload user (admin or moderator) - Payload's own default
// when no access block is given. `isAdmin` requires the admin role.
export const isLoggedIn = ({ req: { user } }: { req: { user: unknown } }) => !!user;

export const isAdmin = ({ req: { user } }: { req: { user: unknown } }) =>
  !!(user && (user as Record<string, unknown>).role === "admin");
