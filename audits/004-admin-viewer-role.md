# Audit 004: Admin viewer role

**Date:** 2026-12-10
**Scope:** Uncommitted changes on `main` (base `aa98737`) that add the `viewer` role and the `admin.view` / `admin.manage` permissions: `src/lib/types/auth.ts`, `src/lib/server/auth/guards.ts`, `src/hooks.server.ts`, `src/lib/admin.ts`, `src/routes/Nav.svelte`, every `src/routes/admin/dashboard/**` page with actions, `src/lib/server/auth/users.ts` (role sort) and `migrations/014_viewer_role.sql`. I also followed every client-side `isAdmin()` caller outside `/admin` (the WoW pages and `Header.svelte`).
**Checks run:**
- Read the full diff and `audits/audit_instructions.md`.
- Listed every admin page, form action, `/api/admin` endpoint and dev-only nav page, plus every `roleAtLeast` / `.role` comparison in `src`.
- Read each admin `load` to make sure GET requests only read.
- `svelte-check` and ESLint on the changed files.
- Earlier in the session, a browser test on the local dev server with a temporary viewer account:
  - All 12 dashboard pages load for the viewer.
  - None of the controls in the 37 POST forms are enabled.
  - Direct POSTs to the job run, role change and cache clear actions return 404.
  - The test account was deleted afterwards.

## Access model as built

| Who | GET admin pages and `/api/admin` | POST (form actions, API writes) |
| --- | --- | --- |
| Anonymous, guest, member, officer | 404 | 404 |
| `viewer` | Allowed (`admin.view`) | 404 in the hook, and 403 again in each action (`requirePermission(…, 'admin.manage')`) |
| `admin`, `owner` | Allowed | Allowed |
| Maintainer's machine (`LOCAL_ADMIN=on`, dev, no proxy headers) | Allowed | Needs a signed-in admin, as before |

## Found and fixed

| # | Severity | Area | Problem | Fix |
| --- | --- | --- | --- | --- |
| 1 | Low | WoW pages | `isAdmin()` now includes viewers, so the WoW page's **Refresh** button, the **Refresh All** button in its cache panel and the character **Cache** tab refresh button showed up enabled for viewers. The server only honors these from the maintainer's machine (`isLocalRequest` in `api/wow/+server.ts` and `api/wow/character/refresh/+server.ts`), so nothing ran. But the buttons looked live, which goes against "view but not execute". | New `isAdminViewer()` in `src/lib/admin.ts`. The three buttons are `disabled` when it's true (`wow/+page.svelte`, `wow/panels/Cache.svelte`, `wow/character/Character.cache.svelte`). |
| 2 | Nit | Guards | `requireRole` and `hasRole` became unused once every action moved to `requirePermission`. | Removed, along with the unused `roleAtLeast`/`Role` imports in `guards.ts`. |
| 3 | Nit | Formatting | New lines in `hooks.server.ts`, `guards.ts` and `types/auth.ts` ran past 100 characters. | Wrapped or shortened. |
| 4 | Medium | Privacy | Viewers saw every account's email, session IPs and audit-log IPs, plus emails inside audit details (email added, account deleted, details changed). Searching by email or IP and sorting by email also worked, which would reveal hidden values. | New `admin.personal` permission (admin and owner, plus the maintainer's machine). Without it, `src/lib/server/admin/personalData.ts` masks values in the users list, user detail and audit log loads before they leave the server: emails become `l•••@•••.com`, IPs `•••.•••.•••.•••`, and emails inside audit details are masked too. `listUsers` and `listAudit` take `searchEmail` / `searchIp` flags so viewer searches only match names, and an email sort falls back to name. Verified as a viewer: no raw email or IPv4 address in the HTML of the users list, the audit log or 4 user detail pages, and searches for `@` or IP digits found nothing. |

## Left as is

- **What viewers still see unmasked:** linked sign-in names, session user agents, recovery-codes-left, Discord member lists and activity, and the analytics live feed. The feed stores no IPs, only hashed visitor IDs and countries. Emails and IPs are masked (#4).
- **`viewer` sits above `officer` in the `ROLES` ladder.** So `roleAtLeast(viewer, 'officer')` and `roleAtLeast(viewer, 'member')` are true. Nothing gates on `member` or `officer` today. Any new check should use `can()` with a permission, not `roleAtLeast`, or a viewer will inherit it. The two `roleAtLeast(…, 'admin')` checks left in `members/profiles.ts` (seeing and editing private profiles) correctly exclude viewers.
- **Local, signed-out viewing now shows the viewer UI:** the badge and disabled buttons. Those actions already returned 404 there, so the UI now matches what the server allows.
- **Viewers aren't counted in analytics.** `Header.svelte` skips pageviews when `isAdmin()` is true, the same as for admins.
- **Read-only GETs still call outside services.** A viewer opening Orbot → Reactivate or Server triggers the same Discord reads as an admin would. Those calls are reads with no side effects.
- **The WoW refresh buttons are still enabled for remote admins, even though the server ignores them off the maintainer's machine.** This was already the case before this change and is out of scope.
- **Not checked in the browser:** the WoW fixes in #1. `svelte-check` passes, but they weren't clicked through with a viewer account.

## Defenses that held

- **One choke point.** The hook matches on SvelteKit's `route.id`, so every request that reaches an admin route, whatever its URL, goes through the same check. Every non-GET/HEAD method needs `admin.manage`, so a new admin action is protected even if it forgets its own guard.
- **All admin `load` functions only read.** They query, redirect, or make Discord reads. None writes on GET, so `admin.view` can't trigger a change.
- **Role changes stay limited.** Only admins can assign `viewer` (`ASSIGNABLE_ROLES`, checked server-side). `owner` still can't be assigned, and the migration keeps the single-owner index.
- **Disabled controls can't be re-enabled from the page.** `fieldset disabled` disables everything inside, whatever a button's own `disabled={busy}` binding says.

## Mistakes to avoid

- **Widening a client-side role helper widens every caller.** `isAdmin()` gained viewers, and the WoW pages used it to show working controls. When a helper's meaning changes, grep all its callers, including those outside `/admin`.
- **CRLF files break newline-anchored scripted edits.** A Node replacement that matched `"<script lang=\"ts\">\n"` missed in `wow/panels/Cache.svelte` after earlier replacements in the same run had already applied. Use the Edit tool or check line endings first, and re-run checks after a partial failure.
- **Mechanical re-indentation hides the real diff.** Wrapping form contents in a `fieldset` re-indented whole blocks of `OrbotPanel.svelte` and `UserDetail.svelte`. Review those with `git diff -w`.

## Inconsistencies noted

- The account popup shows the role as "Viewer" (capitalized raw value), while the dashboard badge says "Admin Viewer".
- `canManageAdmin()` is role-only, while `isAdmin()` also counts the maintainer's local machine. That's deliberate: the server allows local reads but not local writes. Keep the two apart.
