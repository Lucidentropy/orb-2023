# Audit instructions

Use this file as the standing brief for every audit. The site-wide checks apply to all of them; the standing review questions cover account-system audits (user control panel, authentication, sessions and admin access). Read the current request, this file and the latest relevant numbered report first. Add newly requested checks and recurring mistakes here when they will help the next audit. Keep individual findings, dates and closure evidence in the numbered reports.

## Scope the run

1. Record the date, branch or commit, working-tree changes in scope and merge base or earlier feature commits. Inspect history by path. A recent UI commit may call a credential or database helper introduced earlier.
2. Inventory public entry points, form actions, JSON endpoints, provider starts and callbacks, page-data loads, background cleanup and admin APIs. Follow callers through hooks, guards, database access, schema and migrations, then follow sensitive data back out through layouts, logs, mail and analytics.
3. Read the prior findings. Mark relevant ones fixed, still open, superseded or unverified with current evidence. Keep unrelated history intact. Default to a review and report when the user requests an audit. When fixes are requested, record what changed and how the result was verified.

## Standing review questions

| Area | Questions to answer |
| --- | --- |
| Broken credentials | Can any branch issue a session, challenge or equivalent token for missing, wrong, malformed, revoked, expired or stale credentials? Trace the success predicate, including dummy hashes, provider-only accounts, missing users, email changes, disabled users, guest upgrades and disabled feature flags. Distinguish first-factor acceptance, session issuance and a session actually accepted on the next request. |
| Sessions and two-step | Check entropy, storage, cookie scope and flags, expiry, renewal, rotation, logout and revoke-one/all. Check current-session exceptions, password changes, resets, account disable/re-enable and guest-to-user transitions. Check challenge audience, lifetime, one-time use and revocation. Verify TOTP replay handling, recovery-code consumption, pending setup and concurrent changes. |
| Providers and recovery | Check provider identity format, state, PKCE where applicable, nonce, verified claims, fixed endpoints and return URLs. Bind callback to initiating browser, user and login/link intent. Check duplicates, ownership, unlinking the last usable credential and rollback on partial failure. Trace verification and reset tokens through issuance, delivery, consumption, session invalidation and address changes. |
| Admin access | Inventory every privileged page, API, action, alias, data request and maintenance endpoint. Compare the guard's route identity with the framework's matched route. Check anonymous, guest, member, officer, admin, owner and local access, including cross-user targets, direct server access, proxies and backend errors. Confirm permission checks before both disclosure and mutation. |
| Untrusted input | Include params, query strings, redirects, request bodies, JSON primitives, missing fields, headers, cookies, IPs, provider responses, profile text, search, sort and pagination. Check types, lengths, allowlists, canonicalization, request size, ownership, CSRF/origin, escaping at output and structured error responses. Invalid profile updates must preserve existing privacy settings. |
| Database safety | Follow each input to its query. Distinguish bound values, quoted identifiers, allowlisted SQL fragments and raw SQL. Check LIKE semantics, UUID casts, scope of writes, expected row counts, uniqueness, indexes, constraints and cascades. Follow multi-step operations across transactions, retries and concurrency. Check that stale data cannot authorize a write and that failed operations leave accounts recoverable. |
| Query frequency | Trace a single user gesture end to end, including hook, SSR/layout, client effects, autosave, API, invalidation and audit writes. Identify repeated reads, full-list ownership checks, per-row loops, unbounded results and redundant writes. Separate intentional fresh authorization reads and memoized work from actual round trips. Give counts with assumptions, and distinguish static estimates from measured SQL or plans. |
| Privacy and output | Trace credentials, profile fields, IPs and session metadata into HTML, JSON, logs, exception messages, analytics, referrers, email previews and caches. Check search/list results as well as detail views. Verify who can access a development feature when the process is shared. Review transport configuration and success feedback together. |
| Availability and abuse | Verify throttling scope, trusted source IP through the actual proxy chain, behavior across processes, expensive password operations, expensive queries and provider timeouts. Check how mail, database and provider failures affect the action, user message and audit trail. |

## Site-wide checks

Run these on every audit, whatever its topic, for the files and features in scope.

Admin pages (`/admin`) are used by the maintainer on a desktop almost all the time. Don't check or report their mobile layout or accessibility, unless a page is entirely unusable on a phone. Security checks such as admin access and untrusted input still apply in full.

| Area | Questions to answer |
| --- | --- |
| Secrets in git | Are any sensitive files tracked or staged: `.env` variants, keys, certificates, tokens, database dumps, backups, logs, local config, exports of user data or internal game data? Check `git ls-files`, the working-tree changes and history by path, not just `.gitignore`. A file removed from the tree is still in history; note it rather than rewriting history. |
| Secrets in served files | Is anything sensitive reachable by URL: files under `static/` (including `static/data/`), build output, source maps, debug or export folders, uploads and endpoints that return files? Check that internal data, credentials, raw dumps and tool output stay out of `static/` and that dev-only routes are hidden with `notFound`. |
| Data leaked to the browser | Does page data, layout data, JSON, an inlined module or a client bundle tell a visitor something they are not allowed to know? Examples: admin menu entries, admin route names, permission lists, other users' fields, feature flags, internal IDs or config shipped to a non-admin. Filter on the server before the data is sent; hiding it in the UI is not enough. Inspect what a logged-out visitor and an ordinary member actually receive. |
| Over-reliance on an API | Does any page or service break, hang or render empty when a single outside API is slow or down? Identify pages whose whole content depends on one live call, SSR loads that await an API without a timeout, and features with no cached or static fallback. |
| Staleness | Can every API-backed feature keep working indefinitely on its last good copy if the source stops responding for good? Check that expired cache entries are served when a refresh fails rather than deleted or treated as a miss, that failures don't overwrite good data with empty data, that errors are cached briefly so they aren't retried on every request, and that the page shows stale data rather than an error. |
| 3D scenes and assets | Does every 3D scene have a background color (on the container and the renderer clear color) that shows before load, on WebGL failure and while assets stream in? On mobile or low-power devices, does it drop to its lowest settings (pixel ratio, shadows, post-processing, particles, draw distance, texture size) and respect reduced motion? Are the delivered models, textures and data files a sensible size: compressed, no unused data, loaded on demand rather than up front? Report the total transfer size for each scene. |

## Evidence and deliverables

- Give each material finding a severity, source path and line or symbol, affected account state or deployment precondition, concrete consequence, proposed correction and observable closure criterion. Lead with the findings that could expose accounts or administrative actions. Include the defenses that held and the limits of the review.
- Use existing checks and focused defensive regressions when available. Use isolated fixtures and inert tokens for verification. Keep passwords, keys, live token values, personal account records and operational bypass instructions out of reports. State precisely what was inspected or run and what still requires deployment evidence.
- Inspect the numeric prefixes in `audits/`, take the largest plus one and preserve the existing padding. Ignore unnumbered support files when choosing the number. Create a new descriptive Markdown report without overwriting an older one. Verify referenced paths, inspect the final files and report the results in chat.

## Recurring mistakes to avoid

- A hidden link or client-side role check does not protect the handler. A tested canonical URL does not cover every request that dispatches to the same route.
- Separate proof of identity from permission to link, reset, delete or administer. A valid signature still needs a purpose, subject, audience, expiry and the required account state.
- Keep timing equalization outside the authorization decision. Check provider-only and partially registered users alongside ordinary password users.
- Parameter binding cannot fix an update aimed at the wrong owner or a check that becomes stale before a write. A transaction containing only half of a credential change still leaves a failure window.
- Follow token-bearing **path segments** as well as query parameters. A hashed token in the database can still appear in plain text in navigation telemetry.
- While editing the CP, preserve pending form input across refreshes, test short and long notices, and verify feature-flag and reduced-motion states. Audit 001 records regressions from partial block replacements, stale line numbers and shell-escaped regular expressions. Match edits on surrounding code and re-read the resulting expressions and blocks.
- Admin checks go through permissions (`can()`, `requirePermission`), not `roleAtLeast`: the `viewer` role sits above `officer` on the ladder but must not inherit anything. Check `admin.view` versus `admin.manage` on every new admin control and every caller of the client helpers in `$lib/admin.ts`, including pages outside `/admin`.
- Preserve intentional security work when reducing query counts. Recheck each finding against the current checkout before carrying it forward.
