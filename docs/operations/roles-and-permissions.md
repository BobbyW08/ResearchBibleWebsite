# Roles and Permissions

Two separate identity systems. They never check each other.

---

## Payload admin users (site operators)

**Who:** Bobby and any moderators he creates. Login at `/admin`.

**How they exist:** Created at `/admin/create-first-user` (Bobby's account) or `/admin/users` (new moderators). Stored in `payload_cms.users`. These accounts have no relation to visitor accounts.

**Roles** (set on the `Users` collection `role` field):

| Role | Default | What they can do in `/admin` |
|---|---|---|
| `admin` | No | Full read/write/delete on all Payload collections and globals. Bobby's account. |
| `moderator` | Yes (default on new user creation) | Intended: moderate posts, comments, reports and profile status. As enforced: see below. |

`src/payload/access/roles.ts` exports `isAdmin` (role === "admin") and `isLoggedIn` (any Payload user); every collection and global uses one of them. `Users` is self-or-admin for read/update (a user can edit their own account, never someone else's), admin-only for create/delete, and the `role` field itself is admin-only to update - a moderator cannot self-promote. `VisitorProfiles` lets any Payload user read/update (moderators set `status` to suspend accounts) but restricts every other field and delete to admin. `Posts`, `Comments` and `Reports` give moderators read/update (hide/remove content, action/dismiss reports) but admin-only delete. Every other collection and global (site content, financial/analytics data) is admin-only for every write operation. Moderator accounts are safe to create.

**How to create a moderator:**
1. Bobby logs in to `/admin`
2. Navigate to Users collection
3. Create new user with email + temporary password
4. Set role to `Moderator`
5. Share credentials with the moderator, have them reset their password

---

## Visitor accounts (site members)

**Who:** Parents and professionals who sign up at `/sign-in`. Login handled by Neon Auth.

**How they exist:** After sign-up, visitors must complete `/welcome` to create a `visitor_profiles` record. The profile record holds their role.

**Roles** (set on the `VisitorProfiles` collection `userRole` field):

| Role | Who | What they can access |
|---|---|---|
| `parent` | Parents | Community posts/comments with `audience: "parent"` or `audience: "all"`. Courses. Own profile. |
| `professional` | Peer support professionals, therapists, etc. | Community posts/comments with `audience: "professional"` or `audience: "all"`. Courses. Own profile. |

Audience enforcement happens server-side in `app/(app)/community/post/[id]/page.tsx` and the community feed query. The API routes (`/api/community/*`) re-verify the session and profile before writing.

**Suspension:** Bobby can set `status: "suspended"` on a `visitor_profiles` record in `/admin`. It blocks new posts, new comments and lesson pages. Other gated pages and routes do not check it yet; see "Suspended profiles" in `docs/operations/auth.md`.

**How to suspend a visitor:**
1. Bobby logs in to `/admin`
2. Navigate to Visitor Profiles collection
3. Find the profile by display name or user ID
4. Set status to Suspended, save

---

## What is NOT currently enforced

- Rate limiting persistence across Vercel serverless instances. In-memory only; resets on cold start. Acceptable for launch.
