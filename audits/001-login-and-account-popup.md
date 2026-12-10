# Audit 001: Login page and account popup

**Date:** 2026-12-09
**Scope:** Uncommitted changes to the login page, two-step login page, account popup (`AccountModal.svelte`), private profiles and the "two-step authentication" rename.
**Checks run:** read the full diff, ESLint and `svelte-check` on changed files, Prettier check (compared against `HEAD`).

## Found and fixed

| # | Area | Problem | Fix |
| --- | --- | --- | --- |
| 1 | Account popup | Every save reloaded the account and overwrote the profile form, so a game ticked while an auto-save was in flight was silently undone. | `load(keepProfileForm)` skips resetting the form after a profile save. |
| 2 | Account popup | All success messages moved to a one-line, auto-hiding header notice. Long notices (recovery code used, welcome) overflowed the popup, covered the name and vanished before they could be read. | Header only takes notices of 40 characters or less; longer ones show in an `alert-success` box. |
| 3 | Account popup | `roleAtLeast` left imported after the Admin dashboard link was removed (new ESLint error). | Removed the import. |
| 4 | Account popup | "Add an email on the Account tab first." referred to a tab layout that no longer exists. | "Add an email above first." |
| 5 | Login page | The "email is disabled" note replaced the sign-up link unconditionally, even when email works. | Shown only when `emailEnabled` is false; otherwise the sign-up link is back. |
| 6 | Both | Empty `<div>` wrappers left over from a removed `min-height`, and an unused `code-boxes` class on the two-step page. | Removed. |
| 7 | Account popup | Mis-indented blocks from scripted edits: a stray `{:else}`, the Battle.net title, the owner-only Delete Account block, the footer. | Re-indented. |
| 8 | Login page | Icon grow animation ignored `prefers-reduced-motion`, unlike every other animation. | Disabled under reduced motion. |
| 9 | Account popup | `closeSection` waited a fixed 200 ms even with reduced motion on. | No delay when motion is reduced. |

## Left as is

- **Repeated row header markup.** The icon, title, arrow and subtitle block is copied for every expandable section (7 times). A `{#snippet}` would remove the duplication; deferred as a larger refactor.
- **Auto-save after closing.** A queued profile save still runs if the popup closes within 0.6 s of a change. It saves what the user picked, so it stays.
- **QR code colors** are hard-coded hex in `twoFactor.ts`. Theme tokens can't reach server-rendered SVG, so this is acceptable.
- **Prettier** reports the main files, but they were already unformatted at `HEAD`; reformatting is out of scope.

## Mistakes to avoid

- **Shell-escaped regexes lose backslashes.** Editing through `sed` or `node -e` inside bash turned `/\D/` into `/D/` and `[\s-]` into `[s-]` three times. Use the Edit tool for any line with a backslash, and grep the result.
- **Splitting a block across two replacements** left four orphaned lines of an `$effect` in the middle of the state declarations. Replace a block in one edit.
- **Line-number edits after deleting lines** hit the wrong line (the games form missed its auto-save). Match on text, not line numbers, once a file has changed.
- **Removing a feature leaves residue:** unused imports, stale copy that mentions old tabs, wrappers and classes that only existed for it. Search for them when something is removed.
- **Reloading server state over a form** the user is still editing causes lost input. Only refresh the parts a save actually changed.
- **Changing where a message appears** needs every message checked, not just the one in front of you (short "Profile saved." vs. long notices).
- **Copy written to the letter of a request** can drop behavior (the sign-up link). Keep the old behavior behind a condition when the request only fits one state.

## Inconsistencies noted

- New animations should all respect `prefers-reduced-motion`; check each one.
- Section titles use Title Case, while button labels and body text use sentence case. Keep that split.
- Classes added from script (like `.closing`) need `:global(...)` in a scoped `<style>`, or Svelte strips them.
