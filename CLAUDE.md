# Clan Orb

Website for Orb, a multi-game online community founded in 2000 (tag `{-o-}`).

## Audience

Most visitors are players of **World of Warcraft**, **Starsiege: Tribes** or **GTA Online**.

- **WoW (`/wow`):** guild members and other WoW players checking the guild roster, character pages (gear, alts, 3D model), guild stats and neighborhood. They know WoW terms (realms, item level, alts), so use them without explaining them.
- **Tribes (`/tribes`):** mostly veterans of the 1998 game coming back to it, plus some newcomers. They want the live server browser, downloads and community links. Newcomers need to see clearly how to get the game running. Link to original hosts rather than rehosting files.
- **GTA Online (`/gta`):** crew members and GTA players looking for the crew roster, vehicle reference and quick-lookup guides (safe codes, locations, payouts). Keep these scannable, since people often read them mid-session on a second screen or phone.

Each game page should make sense to someone who has never heard of Orb.

Smaller groups:

- **Orb members:** gallery, history, other game pages (Elite, Palia, Warframe).
- **Prospective members:** learning who Orb is. Joining is referral-based, through Discord; there are no open applications.
- **The maintainer:** the site is also a place to tinker and show work.

## Goals

- Be the community's home and keep its history (about page, timeline, gallery).
- Provide useful live game tools (server browser, WoW roster, downloads).
- Modernize the codebase over time.
- Keep its personality: retro feel, easter eggs, Webamp, visual effects. Don't flatten this into a generic modern site.

## Tone

Casual, friendly, a bit of humor. Ethos: be a nice person, no politics, all skill levels welcome, don't take it too seriously.

**No advertising or marketing language.** The site isn't selling anything or trying to win anyone over, so copy should read like a friend describing something, not a pitch.

- Avoid sales hooks and persuasive taglines ("Build your backlog without spending a cent"), calls to action ("Don't miss out!", "Join now!"), hype words ("ultimate", "epic", "unleash", "level up your…") and benefit-selling ("everything you need to…").
- Headings and subtitles should say plainly what's there, such as "Free games currently being given away on Steam, Epic and GOG".
- When unsure, leave the subtitle out rather than inventing a hook.

## Authentic game recreations

Some components are finished, faithful recreations of a game's own UI: the Tribes server browser and server modal (`src/routes/tribes/ServerBrowser.svelte`, `ServerModal.svelte`) and any others like them. They are complete and must stay exactly as the game shows them.

- Never change their layout, columns, labels, wording, order, styling or the values shown in each field, including as part of a refactor, cleanup, audit, restyle or shared-component migration.
- This covers the data feeding them too: a backend or API change must keep every field showing what the game shows (the Type column is the mission type such as CTF, not the game name).
- Fix a real bug in one only when asked, and keep the result identical to the game. If a change elsewhere would alter what one displays, stop and ask first.

## How to work

- **Keep diffs small.** Do what was asked. Ask before adding a dependency, refactoring nearby code or adding extra features. The one standing exception is older Svelte syntax (below).
- **Update older Svelte syntax.** When editing a file that has it (`export let`, `$:`, `on:click`, `<slot />` and the like), convert that file to current Svelte 5 syntax.
- **Formatting:** follow `.prettierrc` (tabs, single quotes, no trailing commas, width 100). Many older files use 4 spaces: keep their style when editing them, and don't reformat unless asked. Don't run `npm run format`, which rewrites the whole project.
- **Plan order:** docs and changelog go last in the task list, after testing. Keep the current step accurate, so testing and fixes never run under a docs step.
- **Testing:** match the checks to the change. If it affects gameplay, saves, money or multiplayer, run only the test files that cover it. For anything else, such as wording, looks, docs or admin pages, skip the tests unless one covers exactly what changed. Run the full suite once over everything before a push, or when asked, not before each commit, and don't repeat checks at commit time that already passed on the same change. Run the type check, tests and browser playtest one after another, not at the same time, since together they overload the MacBook.
- **Orbital Velocity's version number:** the last digits go up once per push. The first commit after a push that changes the game raises `VERSION` and starts a new entry in the change log; later commits before the next push add to that entry (see Version in `docs/orbital-velocity.md`).
- **Playtesting Orbital Velocity:** use the `play` server (5175), which doesn't reload when another session saves a file.
- **Sandbox Tests tab:** a new or reworked Orbital Velocity mechanic gets a button on the Sandbox's Tests tab in the same piece of work. Fixed bugs don't need one. Add an entry to `SANDBOX_SCENARIOS` in `src/lib/data/orbitalVelocity/sandboxScenarios.ts` (see Tests in the Sandbox section of `docs/orbital-velocity.md`) and play it through. Keep the older entries working, but only play through the whole list as a regression test when asked.
- **Audits:** when asked to audit or review changes, follow `audits/audit_instructions.md` and also write the results to a new numbered file in `audits/` (`001-topic.md`, `002-topic.md`, …), using `audits/001-login-and-account-popup.md` as the template: scope and checks run, what was found and fixed, what was left and why, mistakes to avoid, and inconsistencies. Read the earlier audits' "Mistakes to avoid" before starting work that they cover.

## Git

By default, use git only to read (`status`, `diff`, `log`, `show`, `blame`).

- **Committing:** only when explicitly asked, for that request only. Stage just the files that belong to the change, using `git add <paths>` rather than `git add -A`.
- **No co-author line:** commit messages get no `Co-Authored-By` trailer. Don't mention leaving it out.
- **After committing (and pushing):** end the reply with the commit message, then the file tree. Any notes or paragraphs go above them, never after. Quote the message as a `>` blockquote. Put the tree in a plain code block: folders on their own lines, files indented two spaces per level under their folder, with `M` (modified), `A` (added) or `D` (deleted) in one aligned column on the right. Don't use box-drawing characters. For example:

  ```
  CLAUDE.md                     M
  src
    lib
      server
        nowPlaying.ts           M
    routes
      api/now-playing
        +server.ts              M
      +page.svelte              M
  ```
- **Change notes on Discord:** a push that raises Orbital Velocity's `VERSION` gets short change notes in the Discord channel, but never post them until the maintainer has seen the exact text and said yes to it. Asking for the push isn't that yes. See `.claude/skills/ov-chat/SKILL.md`.
- **Everything else is off limits** unless the maintainer explicitly asks: no `push`, `checkout`, `restore`, `stash`, `reset`, `merge`, `rebase` or other commands that change the repository, the working tree or a remote.

## Comments and text

- Don't add comments by default.
- Where a comment is warranted, it generally belongs on a top-level function or method and is 1-2 lines at most.
- The exception is a kludge or an unclear mapping, which should be explained where it happens.
- Never add comments or page text that relate to the prompt or conversation: no restating the request, describing what changed or explaining a choice to the person who asked. Code and site copy must read correctly to someone who never saw the prompt.

## Styling

- Use Tailwind 4 utilities with the theme tokens (`text-orb-highlight`, `bg-bg-deep`, `border-border-faint`, `shadow-panel`). Avoid hard-coded colors where a token exists.
- `/styleguide` (`src/routes/styleguide/+page.svelte`) is the reference for every shared class and pattern, with its rules at the top. Read it before building UI, and add new shared patterns to it.
- Reuse the shared classes in `src/lib/themes/orb-default.css` before writing new ones: `btn-*`, `tabs`/`tab`, `btn-filter`, `pager`/`pager-btn`, `check`/`check-input`/`switch-input`, `field-*`, `badge-*`, `alert-*`, `progress`, `orb-card`, `section-label`, `section-row` (two sections side by side).
- Text colors: `text-white` for headings, `text-orb-highlight` for body, `text-orb-muted` for secondary text, `text-orb-subtle` for metadata. Don't fade `text-orb-highlight` below /70 for text or use `orb-accent` for text.
- Text sizes: `text-xs` (12px) is the smallest, badges and labels included. Use the Tailwind scale rather than arbitrary sizes like `text-[10px]` or `text-[0.65rem]`, and don't shrink shared classes with size overrides.
- Controls are flat: no gradients on buttons, tabs, inputs or badges, and no corner larger than `rounded`. Badges are square tags, not pills. The `::` button marker is opt-in with `btn-marker`.
- Site-wide modals use `Modal` (`$lib/components/Modal.svelte`) rather than their own overlay and dialog markup, so they all share the same pop-in animation.
- Anything that points people to Orb's Discord is a button that opens the Discord modal (`openDiscordModal` in `$lib/stores/discord.svelte`), never a direct link to the invite. Only the modal itself links to it.
- Fields that take a value from a known list but can also take a new one use `Combobox` (`$lib/components/Combobox.svelte`), not a `<datalist>` or a select next to a text input.
- Give every button a `btn-*` (or `tab`, `pager-btn`) class rather than relying on the bare `<button>` look.
- An icon next to text always gets a gap from it (`inline-flex items-center gap-2` on the parent); never let an icon touch its label.
- Bare elements (`h1`, `h2`, `section`, `button`, `a`, `ul`) are already styled globally. Check that before adding classes.
- Game pages (WoW, Tribes, GTA and the rest) may match their game's look. Override the `--orb-*` variables on a wrapper first, since all token utilities and shared classes follow them, then add page-specific styles in that page's `<style>` block.
- The Tribes server browser and server modal (`src/routes/tribes/ServerBrowser.svelte`, `ServerModal.svelte`) copy the game's own in-game UI. Don't change how they look, and don't move them onto shared components such as `Modal`, unless the maintainer asks for that specifically.
- Use a scoped `<style>` block only for what Tailwind can't express well, such as keyframes and layered effects.
- Layouts must work on mobile.
- Admin pages (`/admin`) are almost always used by the maintainer on a desktop, so they're exempt from accessibility and mobile checks. Working on a phone is nice to have, but don't audit or verify admin features against either.

## Code layout

| What | Where |
| --- | --- |
| Pages and page-specific components | `src/routes/<page>/` |
| Shared components | `src/lib/components/` |
| Types | `src/lib/types/<topic>.ts` |
| Static data | `src/lib/data/<topic>/` |
| Large data fetched by the browser | `static/data/` |
| Server-only logic | `src/lib/server/` |
| API endpoints | `src/routes/api/<topic>/+server.ts` |

Keep types, data and server logic out of components.

- Wrap page content in `Container` (`$lib/ThemeHandler.svelte`).
- New pages are linked from `navItems` in `src/routes/Nav.svelte`.
- To hide a page or endpoint from someone (admin, local-only, a disabled feature), `return notFound(event)` from `$lib/server/notFound.ts` in `hooks.server.ts` or a `+server.ts`, never `error(404)` or a 403/500. It answers exactly like an address with nothing there; `error()` from those files renders SvelteKit's plain fallback page instead of `+error.svelte`, which gives the page away.
- For cached server fetches, use `cacheFetch` in `src/lib/server/cacheHandler.ts` (`json_cache`). WoW data uses `wowCacheFetch` or `cachedFetch` in `src/lib/server/wow/blizzard.ts` (`wow_cache`).

## WebGL scenes

The 3D scenes (Valheim backdrop, Tribes replay header, Orb armors) must never block navigation or the page transition.

- Start every scene with `await afterPaint()` (`$lib/client/afterPaint.ts`) before creating a WebGL context, fetching assets or building anything. It waits for the page transition (`pageSettled` in `$lib/pageTransition.ts`), a paint and an idle moment. Add more `await afterPaint()` between heavy steps (texture uploads, shader compiles).
- Never pass an `<img>` to `texSubImage3D` or `texImage*` once per tile or layer: the browser re-converts the whole image on every call (2s for 97 layers). Read the pixels once with `imagePixels` (`$lib/client/imagePixels.ts`) and upload from that buffer with `UNPACK_ROW_LENGTH` and `UNPACK_IMAGE_HEIGHT` set to the image's width and height. Without the height, WebGL rejects every layer below the first row of tiles and only logs a console warning.
- Release the context on dispose after `afterPaint()`, not during the page switch.
- Keep the canvas at `opacity-0` until the scene is ready, then fade it in (`transition-opacity`, with `motion-reduce:transition-none`).

## Third-party APIs

Be kind to every outside API: call it as little as the feature needs, and lean on the cache.

- Fetch on the server and go through `cacheFetch` (or the WoW helpers), so visitors share one cached copy and simultaneous requests share one fetch. Never call a third-party API straight from the browser on each page view or poll.
- Pick the longest TTL the feature can live with: days for store art, game info and static game data; hours for rosters and feeds; seconds only for live status such as server lists, voice channels or who's online. Poll from the browser no faster than the server TTL.
- Give every `fetch` a timeout (`signal: AbortSignal.timeout(...)`), check `res.ok`, and fall back to the last cached copy or an empty state when the source fails. An outside service being down or slow must never take a page down with it.
- Don't add cache-busting query strings, and send a `User-Agent` where the API asks for one.
- Don't let visitors' input decide which outside URLs, hosts or records get fetched and stored, unless the input is checked against a known list (the guild roster, the master server list). Otherwise one person can make the server hammer an API and fill the database.
- Retry only network errors, 429s and 5xx, a few times with a growing delay. Don't retry 4xx, and remember 404s briefly so they aren't asked for again right away.

## Game art

When a page lists games, try to show Steam art for them where it suits the layout: a small capsule as an icon in a list, the hero image as a card or section background, or the logo in place of a text title.

- **Look it up on the server.** `src/lib/server/steamGames.ts` has `getGameArt` (capsule, hero, small, logo, release date; batched and cached), `getGameLogo` (current library logo) and `getGameInfo` (store details). Call them from the page's `+page.server.ts` and pass the URLs down.
- **Store the app ID with the data.** Give each game in the data list a `steamAppId`, as the about page does with `communityGames` (see `src/routes/about/+page.server.ts`). Reuse IDs that already exist, such as the gallery's games or `src/lib/data/pogotron/steamApps.ts`, before looking new ones up.
- **Handle games without art.** Games that aren't on Steam (such as WoW and Tribes) have no app ID or art. Leave them without art or use the site's own images, never an unrelated Steam game. Fall back cleanly when a lookup fails or an image 404s.
- **Use judgement.** Skip art where it would clutter the page or slow it down, such as dense tables, long download catalogs or quick-reference guides.

## Page head

Everything in `<head>` must be consistent across the site, so every page handles it the same way:

- Every `+page.svelte` and `+error.svelte` renders `<PageMeta>` (`$lib/components/PageMeta.svelte`). It is the only place that writes `<title>`, `description`, `robots`, `theme-color` and the Open Graph/Twitter tags (the Discord embed). Never write those tags by hand, and never put a `<title>` in a layout or shared component.
- Pass `title` without the site name: PageMeta formats it as `Title | Clan Orb`. Leave it out only on the homepage. Always pass a `description`.
- Embeds default to the orb image (`/images/orb-embed.png`) and the blue highlight color. Override `image`, `color` or `type` only when the page has something specific, such as a WoW character's avatar and class color. Use `largeImage` for screenshots. Pass `noindex` for admin, tool and embed-only pages.
- Site-wide values (`SITE_NAME`, `SITE_TITLE`, the default description, image and color) live in `src/lib/site.ts`.
- File order: `<PageMeta>` first, then a `<svelte:head>` only for page-specific extras (fonts, styles, scripts), then `<script>`, then the markup (usually `<Container>`). Keep the head at the top even when the page has snippets or other blocks.

## Hosting and deployment

clanorb.com is self-hosted. **"The laptop"** always means the server in the maintainer's house that runs clanorb.com (SSH host `laptop-clanorb`, user `clanorb`). It is not this dev machine.

- **The machine:** runs CachyOS (Arch-based Linux). Postgres runs on it too, beside the site. The production `.env` is `/srv/www/clanorb.com/.env` (owned by root, not in git, so deploys leave it alone). This checkout's `.env` points at a database testing is allowed on.
- **Deploying:** `git push` on `main` goes to two places at once, because `origin` has two `pushurl`s: GitHub (`Lucidentropy/orb-2023`), which is only a backup, and the laptop's bare repo `clanorb@laptop-clanorb:/srv/www/_deploy/clanorb.git`, which is the deploy. A `laptop` remote points at the same bare repo. Its `hooks/post-receive`, on a push to `main` only, checks out into the live directory `/srv/www/clanorb.com` (`git checkout -f main`, owned by `clanorb`; it holds the repo files plus `node_modules`, `.svelte-kit` and `build`), runs `npm install` and `npm run build` there, then `pm2 restart clanorb` and `pm2 save`. The live site updates about 20 seconds after the push. A failed build stops the hook before the restart, so the old build keeps running. Pushing is deploying, so never push unless asked.
- **Process:** PM2 app `clanorb` runs `/srv/www/clanorb.com/build/index.js` (`ecosystem.config.cjs`, `--env-file=.env`). The deploy hook runs as `clanorb`, so the live process belongs to the `clanorb` user's PM2; inspect it with `sudo -u clanorb pm2 …`. Running `pm2` as `lucid` shows a separate, stale list with no running process. The `.env` sets `NODE_ENV`, `DATABASE_URL`, `STEAM`, `STEAM_LOGIN`, `BLIZZARD_CLIENT_ID`, `BLIZZARD_CLIENT_SECRET`, `BATTLENET_LOGIN`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_LOGIN`, `ORBOT_TOKEN` and `ORBOT_AUTOSTART`, but not `ORIGIN`, `SMTP_URL` or `MAIL_FROM`. Node listens only on `127.0.0.1:3000` and trusts one proxy hop (`ADDRESS_HEADER=x-forwarded-for`, `XFF_DEPTH=1`).
- **Public traffic:** a Cloudflare Tunnel sends `clanorb.com` and `www.clanorb.com` straight to `http://localhost:3000` and answers 404 for anything else. No ports are open on the home network. The tunnel is still named `staging`, a leftover from the Heroku days; the name means nothing now. `cloudflared` runs by hand as user `lucid` (`cloudflared tunnel run --credentials-file /home/lucid/.cloudflared/<id>.json staging`), with no systemd unit.
- **Restarts:** deploys restart the site through PM2, and the tunnel reconnects on its own after an internet outage. A full reboot of the laptop is untested since the switch to production: the tunnel has no service and the PM2 startup unit (`pm2---hp.service`) shows as failed, so after a reboot check both and, if needed, start the tunnel and run `sudo -u clanorb pm2 resurrect`.
- **Caddy is not in the path.** The live Caddy (systemd `caddy`, config `/etc/caddy/Caddyfile`) only serves `:2025` → `localhost:3000`, and nothing is known to use that port. The repo's `Caddyfile` is not what the laptop runs, and visitors never pass through Caddy.
- **Orbot**, the Discord bot, runs inside the site's process (see `audits/003-orbot-discord-bot.md`). Its Claude tab picks the one channel Claude Code can read and post in, through `/api/orbot/relay`. Claude can also ask people about their Orbital Velocity issue reports (`/api/orbot/tickets`) and send game news (`/api/orbot/news`) by direct message, only to those who opted in. All of it uses the key in `ORBOT_RELAY_KEY` (only in the `.env` of machines Claude runs on, not the laptop's). Apart from the site and Orbot, the laptop does nothing else of note.
- **No staging.** `staging.clanorb.com` no longer exists. It used to point at the laptop while Heroku served the main site. Now the laptop is production, and any `staging` reference is a leftover.
- **Heroku is gone.** The site no longer uses Heroku in any way. Treat any mention of it in code, docs, comments or history as outdated, and don't suggest it, Procfiles or Heroku config.

## Stack and commands

SvelteKit 2, Svelte 5, TypeScript (strict), Tailwind 4, Postgres (cache), `adapter-node`.

- `npm run dev`: dev server (5173), plus the `play` server (5175), which has no hot reload
- `npm run play`: the `play` server on its own
- `npm run build`, then `npm start`: production build
- `npm run check`: type check
- `npm run lint`: ESLint and Prettier

Tests are in `tests/` and run with `node --test <file>`. Most cover Orbital Velocity (see `tests/orbital-velocity/README.md`); the rest of the site has very few. `check` and ESLint already report errors on the existing code, so don't expect a clean run: make sure your changes add no new ones.

Environment variables live in `.env` (never commit it): `DATABASE_URL`, `STEAM`, `BLIZZARD_CLIENT_ID`, `BLIZZARD_CLIENT_SECRET`, `NODE_ENV`.
