# Audit 003: Orbot Discord bot

**Date:** 2026-12-10
**Scope:** Orbot's first version (uncommitted, on top of `ff8868e`): the bot client running in the site process (`src/lib/server/orbot/client.ts`), the server data it reads (`src/lib/server/orbot/guild.ts`), autostart and shutdown in `src/hooks.server.ts`, the admin page `/admin/dashboard/orbot` with its start, stop and restart actions, and the public `/api/discord` endpoint and Discord popup using Orbot's data. New dependency: `discord.js` 14.28.
**Checks run:** `svelte-check` (0 errors project-wide), ESLint and Prettier on the changed files, `npm run build` (discord.js stays an external import), a standalone run of the client module against Discord with a fake token and with a simulated network outage, the admin page in the browser (unconfigured state, a sample-data copy at desktop and phone widths), unauthenticated POSTs to the three actions, the public widget builder against a mock server, and the Discord popup with the widget fallback and a member count at desktop and phone widths.

## Discord security checklist

| Risk | How Orbot handles it |
| --- | --- |
| Token leak | Read only from `ORBOT_TOKEN` through `$env/dynamic/private`, so it can't reach browser code. Never put in status, page data, audit entries or the activity log; every logged or shown message passes through `redact()`. No `debug` listener (discord.js debug lines describe the token). Checked: the serialized status of a run with a token doesn't contain it. |
| A crash taking the site down | The bot shares the site's process, so an `error` event with no listener would kill the site. `Error`, `ShardError` and `Warn` all have listeners, every async handler catches, and `login()` failures are caught. |
| Mass mentions | `allowedMentions: { parse: [] }` on the client, so nothing Orbot ever posts can ping `@everyone`, roles or users unless that message opts in. |
| Too many intents | Only `Guilds`, `GuildVoiceStates`, `GuildMembers` and `GuildPresences`. No `MessageContent` or message intents: Orbot reads no messages. Message and reaction caches are off. If Discord refuses the privileged intents (close code 4014), it reconnects without them and says so, rather than staying offline. |
| Too many permissions | The page shows whether Orbot has Administrator and warns if so, and logs a warning at sign-in. It needs no permissions yet; Manage Roles only once label management is added. |
| Other servers | Everything works against one server ID (`DISCORD_GUILD_ID` in `src/lib/site.ts`, or `ORBOT_GUILD_ID` if it's a valid snowflake). Other servers it's added to are logged, listed on the page with their owner, member count and the date Orbot was added (one owner lookup per server per connection), and otherwise ignored. An admin can make Orbot leave one with a confirmed POST action, which refuses the Orb server and any ID Orbot isn't in, and is recorded in the audit log. |
| Who can control it | Start, stop and restart are POST form actions: the hook answers 404 to anyone who isn't a signed-in admin (the dev-only local read access covers GET only), each action calls `requireRole(event, 'admin')` again, SvelteKit's origin check blocks cross-site posts, and each is recorded in the audit log. Verified: unauthenticated POSTs got 404 with local read access on. |
| Login abuse | Discord allows about 1,000 logins a day. Starts are serialized, refused while running and 15 seconds apart. Automatic retries after a temporary failure wait 1, 5, 15, 30 then 60 minutes, and never retry a rejected token. |
| Two copies on one token | Autostart only works outside development, so a dev server doesn't connect with the live bot's session unless someone presses Start. The client is kept on `globalThis` so dev reloads don't open a second connection. |
| Interaction spoofing | Not applicable yet: no slash commands, and no HTTP interactions endpoint (which would need Ed25519 signature checks). |
| Member data | Kept in memory only and never fetched from Discord for visitors. The full member list, roles and linked accounts are shown only to admins. Join and leave events go to the in-memory activity log, not the server console. |
| Public widget data | `/api/discord` builds its answer from Orbot's cache with the same limits as Discord's own widget: only voice channels that `@everyone` can see and join, never the AFK channel, only members who show as online (not invisible), only `Playing` activities, streaming, camera, call start time and reaction GIF only for those public channels (the last two read from raw gateway events, since discord.js drops them; GIF hashes must be plain hex before an image address is built), and members keyed by an HMAC of their Discord ID with a random per-process key instead of the ID itself, so a member keeps the same key between polls (for the join and leave animations) without the ID being shown. Avatar URLs do still contain user IDs, which the widget hides behind its own avatar proxy. Checked with a mock server: hidden channels, invisible members and IDs outside avatar URLs stay out. |
| Name styles | Members' Nitro display name styles (`display_name_styles`, dropped by discord.js) are read from raw member, presence and voice events. Font and effect must be whole numbers under 1000 and colours whole numbers up to 0xFFFFFF, four at most, before they're stored or sent. The popup maps fonts through a fixed list of Google Fonts families, so no visitor or member value ever becomes a font name or URL. |
| Event recording | Off by default. An admin can turn it on from the Activity tab (a POST action with `requireRole`, recorded in the audit log). It writes raw gateway events from the Orb server only, each cut to 2,000 characters and passed through `redact()`, to the in-memory log, and turns itself off after 15 minutes. |

## Found and fixed

| # | Area | Problem | Fix |
| --- | --- | --- | --- |
| 1 | Panel | A variable named `state` clashed with the `$state` rune (type error). | Renamed to `stateInfo`. |
| 2 | Panel | The setup notice inside `alert-info` (a flex container) laid its inline `<code>` out as separate columns. | Wrapped the text in a `<p>`. |
| 3 | Client | A temporary failure at boot (network or Discord down) left the bot offline until someone pressed Start. | Retries with a growing wait; Stop and Start cancel a pending retry. Tested with a simulated outage. |
| 4 | Client | A Stop pressed while the privileged-intent fallback was closing the old client could be followed by a reconnect. | The fallback checks the generation again after closing and gives up if anything else took over. |
| 5 | Panel | Role names in the member table had commas jammed against the colour dots. | A wrapping list with spacing, no commas. |
| 6 | Panel | The activity table forced sideways scrolling on phones. | Smaller minimum width; long messages wrap. |

## Left as is

- **Not tested against the live bot.** No token is set yet, so sign-in, the member fetch, the 4014 fallback and voice data were checked by reading the code and a sample-data render, not live.
- **`lastError` stays after Stop.** It shows the most recent failure until the next start, which helps after a failed autostart.
- **`/api/discord` falls back to the widget.** It uses Orbot only while Orbot is online with the privileged intents and every member loaded; otherwise it serves the Discord widget as before, adding the member count when Orbot has one.
- **Avatar URLs carry user IDs.** Discord IDs aren't secret (anyone in the server can copy them), and hiding them would mean proxying every avatar through the site.
- **Some name fonts fall back to the site font.** Pricedown (17) needs a paid web licence, Néo-Castel (7) is sold only, and Sinistre (10) plus the retired Compagnon (5) and Ribes (9) are free but not on Google Fonts, so they'd have to be downloaded into the project. Those names still get their effect and colours.
- **The font-ID list isn't from Discord.** Discord doesn't publish it; it comes from open-source clients that read it out of Discord's web app. A new font Discord adds will show in the site font until it's added to `src/lib/data/discord/nameStyles.ts`.
- **Effects are close, not exact.** Neon, glow, toon and pop are drawn with CSS shadows and Gradient, Prism and Glow with a clipped background, which is near Discord's look but not identical.
- **Roadmap planned a separate bot process.** It runs inside the site so it can be started and stopped from the dashboard without another pm2 entry. If it ever needs to restart separately from the site, `client.ts` can move to its own process with the outbox table the roadmap describes.

## Mistakes to avoid

- **Don't name a Svelte 5 variable `state`, `derived` or `effect`.** The compiler reads `$state`-style uses as store subscriptions.
- **Shared alert classes are flex containers.** Wrap mixed inline content in one element.
- **Anything awaited outside the start/stop queue can be overtaken.** After an `await` in the client, check the generation before acting again.
- **discord.js drops newer Discord fields.** Check the raw gateway event (turn on event recording) before deciding something isn't available.
- **Never attach a `debug` listener or log raw discord.js errors** without `redact()`.

## Inconsistencies noted

- The roadmap's file tree lists `bot/` as its own process and an outbox table; the first version is in-process, so those entries describe a later option.
